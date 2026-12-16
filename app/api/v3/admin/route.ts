import { NextRequest,NextResponse } from "next/server";
import { isV3Id,v3AdminAuthorized,v3Db,v3Enabled,v3Environment } from "@/lib/v3/release";
import {usageResultId} from "@/lib/v3/usage";
export const runtime="nodejs";
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});
export async function GET(request:NextRequest){
  if(!v3Enabled())return json({error:"Not found"},404);
  if(!v3AdminAuthorized(request.headers.get("authorization")))return json({error:"管理用トークンを確認してください。"},401);
  const id=request.nextUrl.searchParams.get("id");
  const delivery=request.nextUrl.searchParams.get("deliveryDiagnosis");
  const page=Number(request.nextUrl.searchParams.get("page")??"0");
  if((id&&!isV3Id(id))||!Number.isSafeInteger(page)||page<0||page>1000)return json({error:"入力値を確認してください。"},400);
  try{
    if(delivery){
      if(!isV3Id(delivery))return json({error:"入力値を確認してください。"},400);
      const db=v3Db(),env=v3Environment();
      const lead=await db.from("karte_leads").select("email,recipient_name,company_name,created_at").eq("result_id",usageResultId(env,delivery)).maybeSingle();
      if(lead.error)throw lead.error;
      if(!lead.data)return json({error:"結果送付の登録が見つかりません。"},404);
      const report=await db.from("v3_diagnoses").select("id,result_json,attributes_json").eq("id",delivery).eq("environment",env).eq("status","complete").maybeSingle();
      if(report.error)throw report.error;
      if(!report.data)return json({error:"診断結果が見つかりません。"},404);
      return json({data:{...report.data,contact_at:lead.data.created_at,contact_json:{
        companyName:lead.data.company_name??"",name:lead.data.recipient_name??"",email:lead.data.email
      }}});
    }
    const query=v3Db().from("v3_diagnoses").select(id?"id,contact_json,contact_at,completed_at,attributes_json,result_json":"id,contact_json,contact_at,completed_at")
      .eq("environment",v3Environment()).eq("status","complete").not("contact_at","is",null);
    const {data,error}=id?await query.eq("id",id).maybeSingle():await query.order("contact_at",{ascending:false}).range(page*50,page*50+49);
    if(error)throw error;
    if(id&&!data)return json({error:"面談希望の診断が見つかりません。"},404);
    return json({data});
  }catch{return json({error:"診断データを取得できませんでした。"},503);}
}
