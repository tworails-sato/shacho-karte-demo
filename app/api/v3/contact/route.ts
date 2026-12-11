import { NextRequest,NextResponse } from "next/server";
import { BOOKING_URL,isV3Id,isV3Token,linkV3Contact,V3_COOKIE,v3Enabled } from "@/lib/v3/release";
export const runtime="nodejs";
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});
export async function POST(request:NextRequest){
  if(!v3Enabled())return json({error:"Not found"},404);
  if(request.headers.get("origin")!==request.nextUrl.origin)return json({error:"送信元を確認できません。"},403);
  const token=request.cookies.get(V3_COOKIE)?.value;
  if(!isV3Token(token))return json({error:"受検したブラウザからお申し込みください。"},404);
  try{
    const raw=await request.text();
    if(raw.length>4000)return json({error:"入力内容を確認してください。"},413);
    const body=JSON.parse(raw);
    const field=(k:string)=>typeof body?.[k]==="string"?body[k].trim():"";
    const companyName=field("companyName"),name=field("name"),email=field("email").toLowerCase();
    if(!isV3Id(body?.id)||!companyName||companyName.length>100||!name||name.length>100||email.length>254||
       !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||body.consent!==true)return json({error:"入力内容と同意をご確認ください。"},400);
    if(!await linkV3Contact(token,body.id,{companyName,name,email}))return json({error:"診断結果を確認できませんでした。"},404);
    return json({bookingUrl:BOOKING_URL});
  }catch{return json({error:"連絡先を保存できませんでした。時間をおいてお試しください。"},503);}
}
