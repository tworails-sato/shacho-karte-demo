import {NextRequest,NextResponse} from "next/server";
import {isV3Id,isV3Local,isV3Token,ownedV3PdfData,V3_COOKIE,v3Enabled} from "@/lib/v3/release";
import {deferUsage,markFunnel,notifyByEmail,savePdfLead,saveUsageResult} from "@/lib/v3/usage";
import {printStoredResult} from "@/lib/v3/result-page-pdf";
import {sendResultEmail} from "@/lib/v3/result-email";

export const runtime="nodejs";
export const maxDuration=60;
const json=(value:unknown,status=200)=>NextResponse.json(value,{status,headers:{"Cache-Control":"no-store"}});
export async function POST(request:NextRequest){
  if(!v3Enabled()||isV3Local(request.nextUrl.host))return json({error:"PDF登録はローカル検証では利用できません。"},404);
  if(request.headers.get("origin")!==request.nextUrl.origin)return json({error:"送信元を確認できません。"},403);
  const owner=request.cookies.get(V3_COOKIE)?.value;
  if(!isV3Token(owner))return json({error:"受検したブラウザから保存してください。"},404);
  try{
    const raw=await request.text();
    if(raw.length>4000)return json({error:"入力内容を確認してください。"},413);
    const body=JSON.parse(raw),email=typeof body?.email==="string"?body.email.trim().toLowerCase():"",
      name=typeof body?.name==="string"?body.name.trim():"";
    if(!isV3Id(body?.id)||!name||name.length>100||/[\r\n]/.test(name)||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return json({error:"お名前とメールアドレスをご確認ください。"},400);
    const owned=await ownedV3PdfData(owner,body.id);
    if(!owned)return json({error:"診断結果を確認できませんでした。"},404);
    const {id}=await saveUsageResult(owned.db,owned.result);
    const lead=await savePdfLead(owned.db,id,email,name);
    if(lead==="conflict")return json({error:"登録済みのメールアドレスでお試しください。"},409);
    if(lead==="sent")return json({ok:true});
    if(lead==="created"){
      deferUsage(()=>notifyByEmail("【社長カルテ】結果送付の登録がありました",
        "お名前: "+name+"\nメールアドレス: "+email+"\n結果: https://karte.ceo-sherpa.com/admin/v3?deliveryDiagnosis="+body.id));
    }
    const attempt=isV3Id(body.attempt)?body.attempt:id;
    deferUsage(()=>markFunnel(owned.db,owned.result.environment,owner,attempt,"result_registered"));
    let deliveryStage="pdf";
    try{
      const pdf=await printStoredResult(owner,body.id);
      deliveryStage="email";
      await sendResultEmail(email,id,owned.result.dashboard,pdf);
    }catch{console.warn("v3 result delivery failed",{stage:deliveryStage});return json({error:"登録は完了しましたが、メールを送信できませんでした。同じメールアドレスでもう一度お試しください。"},502);}
    const {error}=await owned.db.from("karte_leads").update({delivery_sent_at:new Date().toISOString()}).eq("result_id",id).is("delivery_sent_at",null);
    if(error)console.warn("v3 result delivery timestamp could not be saved");
    return json({ok:true});
  }catch{return json({error:"登録できませんでした。時間をおいてお試しください。"},503);}
}

