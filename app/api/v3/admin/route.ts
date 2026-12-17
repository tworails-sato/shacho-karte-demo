import { NextRequest,NextResponse } from "next/server";
import { isV3Id,v3Db,v3Enabled,v3Environment } from "@/lib/v3/release";
import { verifyV3Admin } from "@/lib/v3/admin-auth";
import { usageResultId } from "@/lib/v3/usage";
import { adminDate,adminFilters,adminPageSize,adminRow,matchesAdminRow,type AdminFilter,type AdminRow,type DiagnosisRow,type PdfLead } from "@/lib/v3/admin-data";
import { additionalDefinitions } from "@/lib/v3/answer-data";
import { commonQuestions,V3_VERSION } from "@/lib/v3/questions";

export const runtime="nodejs";
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});
const columns="id,status,created_at,completed_at,contact_at,contact_json,attributes_json";
const leadColumns="result_id,created_at,delivery_sent_at,company_name,recipient_name,email";
const questions=new Map([...commonQuestions,...additionalDefinitions].map(q=>[q.id,q]));

export async function GET(request:NextRequest){
  if(!v3Enabled())return json({error:"Not found"},404);
  if(!await verifyV3Admin(request))return json({error:"管理画面にログインしてください。"},401);
  const params=request.nextUrl.searchParams;
  const id=params.get("id")??params.get("deliveryDiagnosis");
  const page=Number(params.get("page")??"0"),filter=params.get("filter")??"all",search=(params.get("q")??"").trim();
  let from:number|null,to:number|null;
  try{from=adminDate(params.get("from"));to=adminDate(params.get("to"));}catch{return json({error:"集計期間を確認してください。"},400);}
  if((id!==null&&!isV3Id(id))||!Number.isSafeInteger(page)||page<0||page>1000||search.length>300||
    !adminFilters.some(f=>f===filter)||(from!==null&&to!==null&&from>to))return json({error:"入力値を確認してください。"},400);

  try{
    const db=v3Db(),env=v3Environment(),signal=AbortSignal.timeout(12_000);
    if(id){
      const {data,error}=await db.from("v3_diagnoses").select(`${columns},question_version,answers_json,result_json`).eq("environment",env).eq("id",id).abortSignal(signal).maybeSingle();
      if(error)throw error;
      if(!data)return json({error:"診断が見つかりません。"},404);
      const lead=await db.from("karte_leads").select(leadColumns).eq("result_id",usageResultId(env,data.id)).abortSignal(signal).maybeSingle();
      if(lead.error)throw lead.error;
      const {question_version,answers_json,result_json,...row}=data;
      const answers=Object.entries(answers_json??{}).map(([qid,value])=>{
        const q=questions.get(qid),values=Array.isArray(value)?value:[value];
        return {id:qid,question:question_version===V3_VERSION?q?.text??"":"",answer:values.filter((v):v is string=>typeof v==="string")
          .map(v=>(question_version===V3_VERSION?q?.options.find(o=>o.value===v)?.label:undefined)??v).join("／")||"―"};
      }).sort((a,b)=>a.id.localeCompare(b.id,"ja",{numeric:true}));
      return json({data:{...adminRow(row as DiagnosisRow,lead.data),question_version,answers,result_json:row.status==="complete"?result_json:null}});
    }

    const summary={executed:0,completed:0,pdfRegistered:0,meetingRegistered:0};
    const data:AdminRow[]=[];
    let total=0;
    const batchSize=200;
    for(let offset=0;;offset+=batchSize){
      let query=db.from("v3_diagnoses").select(columns).eq("environment",env);
      if(from!==null)query=query.gte("created_at",new Date(from).toISOString());
      if(to!==null)query=query.lt("created_at",new Date(to+86400000).toISOString());
      const batch=await query.order("created_at",{ascending:false}).order("id",{ascending:false}).range(offset,offset+batchSize-1).abortSignal(signal);
      if(batch.error)throw batch.error;
      if(!batch.data?.length)break;
      const ids=new Map(batch.data.map(row=>[row.id,usageResultId(env,row.id)]));
      const leads=await db.from("karte_leads").select(leadColumns).in("result_id",[...ids.values()]).abortSignal(signal);
      if(leads.error)throw leads.error;
      const byResult=new Map((leads.data??[]).map((lead:PdfLead)=>[lead.result_id,lead]));
      for(const item of batch.data){
        const row=adminRow(item as DiagnosisRow,byResult.get(ids.get(item.id)!)??null);
        summary.executed++;
        if(row.status==="complete"){
          summary.completed++;
          if(row.pdf)summary.pdfRegistered++;
          if(row.contact_at)summary.meetingRegistered++;
        }
        if(matchesAdminRow(row,filter as AdminFilter,search)){
          if(total>=page*adminPageSize&&data.length<adminPageSize)data.push(row);
          total++;
        }
      }
      if(batch.data.length<batchSize)break;
    }
    return json({data,total,summary,page});
  }catch{return json({error:"診断データを取得できませんでした。期間を絞って再度お試しください。"},503);}
}

