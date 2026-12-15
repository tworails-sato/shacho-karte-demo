import {NextRequest,NextResponse} from "next/server";
import {isV3Id,isV3Local,isV3Token,ownedV3PdfData,V3_COOKIE,v3Enabled} from "@/lib/v3/release";
import {deferUsage,notifyByEmail,savePdfLead,saveUsageResult} from "@/lib/v3/usage";

export const runtime="nodejs";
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
      companyName=typeof body?.companyName==="string"?body.companyName.trim():"";
    if(!isV3Id(body?.id)||!companyName||companyName.length>100||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return json({error:"会社名とメールアドレスをご確認ください。"},400);
    const owned=await ownedV3PdfData(owner,body.id);
    if(!owned)return json({error:"診断結果を確認できませんでした。"},404);
    const {id}=await saveUsageResult(owned.db,owned.result);
    const lead=await savePdfLead(owned.db,id,email,companyName);
    if(lead==="conflict")return json({error:"登録済みのメールアドレスで保存してください。"},409);
    if(lead==="created"){
      deferUsage(()=>notifyByEmail("社長カルテ｜PDF登録",new Date().toLocaleString("ja-JP",{timeZone:"Asia/Tokyo"})+" JST\n集計用結果ID: "+id));
    }
    return json({ok:true});
  }catch{return json({error:"登録できませんでした。時間をおいてお試しください。"},503);}
}
