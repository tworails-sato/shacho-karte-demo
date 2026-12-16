import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";
import { DASHBOARD_VERSION, comparisonRecord, dashboardMetrics } from "./dashboard";
import { V3_VERSION } from "./questions";
import { analyzeEvaluation, type ScoredEvaluation } from "./engine";
import { AiFailure, assertV3GenerationConfigured, generateV3Persistent, type PublicReport } from "./ai-provider";
import {deferUsage,notifyByEmail,resultMessage,saveUsageResult,type ResultData} from "./usage";
import type {Attribution} from "./funnel-data";

export const V3_COOKIE="karte_v3_owner";
export const V3_COOKIE_AGE=90*86400;
export const BOOKING_URL="https://meeting.eeasy.jp/jonetsu-pitch/online";
export const v3Enabled=()=>process.env.V3_ENABLED==="1";
export const v3Environment=()=>process.env.VERCEL_ENV==="production"?"production":"preview";
const isLocalHost=(host:string)=>/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host);
export const isV3Local=(host:string)=>process.env.NODE_ENV==="development"&&isLocalHost(host);
export const isV3Token=(token:unknown):token is string=>typeof token==="string"&&/^[0-9a-f]{64}$/.test(token);
export const isV3Id=(id:unknown):id is string=>typeof id==="string"&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);
export const newV3Owner=()=>randomBytes(32).toString("hex");
const hash=(value:string)=>createHash("sha256").update(value).digest("hex");
const ownerHash=(token:string)=>hash("v3-owner:"+token);
const environment=()=>v3Environment();
export function v3Db(){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!key)throw new AiFailure("not_configured");
  return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
}
function limit(value:string|undefined,fallback:number,max:number){
  const n=Number(value);
  return Number.isSafeInteger(n)&&n>=1&&n<=max?n:fallback;
}
export function answerFingerprint(e:ScoredEvaluation){
  return hash(JSON.stringify([V3_VERSION,DASHBOARD_VERSION,Object.entries(e.answers).sort().map(([k,v])=>[k,Array.isArray(v)?[...v].sort():v]),Object.entries(e.attributes).sort()]));
}
function requestIpHash(request:NextRequest){
  const key=process.env.V3_IP_HASH_SECRET;
  if(!key||key.length<32)throw new AiFailure("not_configured");
  // Use Vercel's overwritten forwarding header, never a client-supplied IP.
  const address=request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim()||"unknown";
  return createHmac("sha256",key).update(address).digest("hex");
}
export async function ownedV3Report(token:string,id:string):Promise<PublicReport|null>{
  if(!isV3Token(token)||!isV3Id(id))return null;
  const {data,error}=await v3Db().from("v3_diagnoses").select("result_json").eq("environment",environment()).eq("id",id)
    .eq("owner_hash",ownerHash(token)).eq("status","complete").maybeSingle();
  if(error)throw error;
  return data?.result_json?.dashboard?data.result_json as PublicReport:null;
}
export async function linkV3Contact(token:string,id:string,contact:{companyName:string;name:string;email:string}){
  const {data,error}=await v3Db().from("v3_diagnoses").update({contact_json:contact,contact_at:new Date().toISOString()})
    .eq("environment",environment()).eq("id",id).eq("owner_hash",ownerHash(token)).eq("status","complete")
    .select("id").maybeSingle();
  if(error)throw error;
  return Boolean(data);
}
export async function ownedV3PdfData(token:string,id:string):Promise<{db:ReturnType<typeof v3Db>;result:ResultData}|null>{
  if(!isV3Token(token)||!isV3Id(id))return null;
  const db=v3Db(),env=environment();
  const {data,error}=await db.from("v3_diagnoses").select("answers_json,result_json,completed_at").eq("environment",env)
    .eq("id",id).eq("owner_hash",ownerHash(token)).eq("status","complete").maybeSingle();
  if(error)throw error;
  if(!data?.result_json?.dashboard)return null;
  return {db,result:{diagnosisId:id,environment:env,completedAt:data.completed_at,answers:data.answers_json,
    dashboard:data.result_json.dashboard as import("./dashboard-report").DashboardDisplay}};
}
export async function persistentV3Result(request:NextRequest,e:ScoredEvaluation,token:string,lookup:boolean,scoringMs=0,usageTerms?:{version:string;recordedAt:string},attribution?:Attribution){
  const started=performance.now();
  const db=v3Db(), owner=ownerHash(token), fingerprint=answerFingerprint(e), env=environment();
  const state=(status:string,id:string,createdAt?:string)=>status==="complete"?{url:`/v3/result/${id}`}:{
    code:status==="generating"&&(!createdAt||Date.now()-Date.parse(createdAt)<180_000)?"in_progress":"previous_failure",status:409
  };
  let preflightFailure:unknown;
  if(!lookup)try{assertV3GenerationConfigured();}catch(error){preflightFailure=error;}
  if(lookup||preflightFailure){
    const existing=await db.from("v3_diagnoses").select("id,status,created_at").eq("environment",env).eq("owner_hash",owner).eq("answer_hash",fingerprint).maybeSingle();
    if(existing.error)throw existing.error;
    if(existing.data)return state(existing.data.status,existing.data.id,existing.data.created_at);
    if(preflightFailure)throw preflightFailure;
    return {code:"not_cached",status:404};
  }
  // The reservation RPC already checks for an existing diagnosis atomically.
  const reservationStarted=performance.now();
  const reservation=await db.rpc("v3_reserve_diagnosis",{
    p_owner:owner,p_answer:fingerprint,p_ip:requestIpHash(request),p_environment:env,
    p_day_limit:limit(process.env.V3_DAILY_LIMIT,env==="preview"?5:30,500),
    p_ip_limit:limit(process.env.V3_IP_DAILY_LIMIT,3,20),p_question:V3_VERSION,p_scoring:DASHBOARD_VERSION,
    p_answers:e.answers,p_attributes:e.attributes
  }).single<{reservation:string;diagnosis_id:string}>();
  if(reservation.error)throw reservation.error;
  const {reservation:status,diagnosis_id:id}=reservation.data;
  if(status==="limited")return {code:"rate_limited",status:429};
  if(status!=="reserved")return state(status,id);
  try{
    const reserved=performance.now(), metrics=dashboardMetrics(e), analysis=analyzeEvaluation(e);
    const knowledgeMs=Math.round(performance.now()-reserved);
    let library:import("./library-fields").Entry[]|undefined;
    if(process.env.V3_LIBRARY_ENABLED==="1"){
      const snapshot=await db.from("v3_library_current").select("id,revision,kind,status,fields").eq("environment",env).order("id");
      if(snapshot.error||!snapshot.data||snapshot.data.length>=1000)throw new AiFailure("not_configured");
      library=snapshot.data;
    }
    const {report,model,processing}=await generateV3Persistent(analysis,metrics,fetch,library);
    const completed=new Date().toISOString();
    const timing={...processing,scoringMs,knowledgeMs,reservationMs:Math.round(reserved-reservationStarted)};
    const saveStarted=performance.now();
    const saved=await db.from("v3_diagnoses").update({
      status:"complete",result_json:report,scores_json:{...comparisonRecord(e,metrics,"local",completed,fingerprint),source:env,processing:timing,...(usageTerms?{usageTerms}:{})},
      completed_at:completed,model
    }).eq("id",id).eq("environment",env).eq("status","generating").select("id").single();
    if(saved.error)throw saved.error;
    const resultData:ResultData={diagnosisId:id,environment:env,completedAt:completed,answers:e.answers,dashboard:report.dashboard,attribution};
    try{
      if((await saveUsageResult(db,resultData)).created)deferUsage(()=>notifyByEmail("【社長カルテ】診断が1件完了しました",resultMessage(resultData)));
    }catch{console.warn("v3 anonymous result recording failed");}
    console.info("v3.processing",{id,environment:env,...timing,saveMs:Math.round(performance.now()-saveStarted),serverMs:Math.round(performance.now()-started)+scoringMs});
    return {url:`/v3/result/${id}`,report};
  }catch(error){
    await db.from("v3_diagnoses").update({status:"failed"}).eq("id",id).eq("environment",env).eq("status","generating");
    throw error;
  }
}
export function v3AdminAuthorized(value:string|null){
  const expected=process.env.V3_ADMIN_TOKEN;
  if(!expected||expected.length<32||!value?.startsWith("Bearer ")||value.length>512)return false;
  return timingSafeEqual(Buffer.from(hash(value.slice(7)),"hex"),Buffer.from(hash(expected),"hex"));
}
