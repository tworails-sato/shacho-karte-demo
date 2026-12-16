import "server-only";
import {createHmac} from "node:crypto";
import {after} from "next/server";
import type {SupabaseClient} from "@supabase/supabase-js";
import type {DashboardDisplay} from "./dashboard-report";
import type {Attribution,FunnelEvent} from "./funnel-data";
import {themeLabel} from "./next-step";

type Scope="production"|"preview";
export type ResultData={diagnosisId:string;environment:Scope;completedAt:string;answers:unknown;dashboard:DashboardDisplay;attribution?:Attribution};
function opaque(scope:Scope,kind:string,value:string){
  const key=process.env.V3_IP_HASH_SECRET;
  if(!key||key.length<32)throw new Error("Missing usage secret");
  return createHmac("sha256",key).update(JSON.stringify([scope,kind,value])).digest("hex");
}
export function usageResultId(scope:Scope,id:string){
  const h=opaque(scope,"result",id);
  return [h.slice(0,8),h.slice(8,12),h.slice(12,16),h.slice(16,20),h.slice(20,32)].join("-");
}
export async function saveUsageResult(db:SupabaseClient,data:ResultData){
  const {dashboard:d}=data;
  const id=usageResultId(data.environment,data.diagnosisId);
  const {data:row,error}=await db.from("karte_results").upsert({
    id,created_at:data.completedAt,environment:data.environment,answers:data.answers,
    scores:{styles:d.styles.scores.map(({id,score})=>({id,score})),
      powers:d.powers.map(({id,average,rank,themes})=>({id,average,rank,themes:themes.map(({id,score})=>({id,score}))}))},
    next_step_text:d.nextStep?.paragraphs.join("\n\n")??null,attribution:data.attribution??{}
  },{onConflict:"id",ignoreDuplicates:true}).select("id").abortSignal(AbortSignal.timeout(3000)).maybeSingle();
  if(error)throw error;
  return {id,created:Boolean(row)};
}
export async function markFunnel(db:SupabaseClient,env:Scope,owner:string,attempt:string,event:FunnelEvent){
  const {error}=await db.from("karte_funnel_events").upsert({environment:env,funnel_id:opaque(env,"funnel",owner+":"+attempt),event},
    {onConflict:"environment,funnel_id,event",ignoreDuplicates:true}).abortSignal(AbortSignal.timeout(3000));
  if(error)throw error;
}
export async function savePdfLead(db:SupabaseClient,resultId:string,email:string,name:string){
  const {data,error}=await db.from("karte_leads").upsert({result_id:resultId,email,recipient_name:name},
    {onConflict:"result_id",ignoreDuplicates:true}).select("id").maybeSingle();
  if(error)throw error;
  if(data)return "created";
  const existing=await db.from("karte_leads").select("email,recipient_name,delivery_sent_at").eq("result_id",resultId).single();
  if(existing.error)throw existing.error;
  if(existing.data.email!==email)return "conflict";
  if(existing.data.delivery_sent_at)return "sent";
  if(!existing.data.recipient_name){
    const saved=await db.from("karte_leads").update({recipient_name:name}).eq("result_id",resultId).is("recipient_name",null);
    if(saved.error)throw saved.error;
  }
  return "registered";
}
export async function notifyByEmail(subject:string,text:string){
  const key=process.env.RESEND_API_KEY?.trim(),to=process.env.NOTIFY_EMAIL?.trim(),
    from=process.env.RESEND_FROM_EMAIL?.trim();
  if(!key||!to||!from)return;
  try{
    const res=await fetch("https://api.resend.com/emails",{method:"POST",
      headers:{Authorization:`Bearer ${key}`,"Content-Type":"application/json"},
      body:JSON.stringify({from,to:[to],subject,text}),signal:AbortSignal.timeout(3000),redirect:"error"});
    if(!res.ok)console.warn("v3 Resend notification failed",res.status);
  }catch{console.warn("v3 Resend notification failed");}
}
export function resultMessage(data:ResultData){
  const d=data.dashboard;
  return ["社長カルテの診断完了",new Date(data.completedAt).toLocaleString("ja-JP",{timeZone:"Asia/Tokyo"})+" JST",
    "テーマ: "+(d.nextStep?themeLabel(d.nextStep.theme):"未設定"),
    "経営力: "+d.powers.map(p=>p.name+" "+(p.rank??"未評価")).join(" / "),
    "流入元: "+(Object.values(data.attribution??{}).join(" / ")||"不明")].join("\n");
}
export function deferUsage(work:()=>Promise<unknown>){
  try{after(async()=>{try{await work();}catch{console.warn("v3 usage recording failed");}});}
  catch{/* Unit tests and non-request contexts have no Next.js lifecycle. */}
}
