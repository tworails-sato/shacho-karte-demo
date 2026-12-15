import { NextRequest, NextResponse } from "next/server";
import { analyzeEvaluation, chooseAdditional, scoreEvaluation, validateInput } from "@/lib/v3/engine";
import { USAGE_TERMS_VERSION, validateDraftAnswers } from "@/lib/v3/answer-data";
import { commonQuestions, V3_VERSION } from "@/lib/v3/questions";
import { AiFailure, generateAiReport } from "@/lib/v3/ai-provider";
import { qaCase } from "@/lib/v3/qa-cases";
import {cleanAttribution} from "@/lib/v3/funnel-data";
import { isV3Local,isV3Token,newV3Owner,persistentV3Result,V3_COOKIE,V3_COOKIE_AGE,v3Enabled } from "@/lib/v3/release";
export const runtime="nodejs";
export const maxDuration=120;
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});
export async function POST(request: NextRequest) {
  const local=isV3Local(request.nextUrl.host);
  if(!local&&!v3Enabled())return json({code:"not_found"},404);
  if(request.headers.get("origin")!==request.nextUrl.origin)return json({code:"origin"},403);
  let body;
  try{
    const raw=await request.text();
    if(raw.length>16000)return json({code:"too_large"},413);
    body=JSON.parse(raw);
    if(!body||typeof body!=="object"||Array.isArray(body))return json({code:"invalid_input"},400);
  }catch{return json({code:"invalid_input"},400);}
  const debug=body.action==="debug";
  if(debug&&(!local||process.env.V3_AI_TRACE!=="1"))return json({code:"debug_disabled"},403);
  let answers=body.answers,attributes=body.attributes;
  if(debug&&body.caseId){
    const scenario=qaCase(body.caseId,body.counter===true);
    if(!scenario)return json({code:"invalid_input"},400);
    ({answers,attributes}=scenario);
  }else if(body.version!==V3_VERSION)return json({code:"version"},409);
  const requiresTerms=body.action==="generate"||(!local&&body.action==="prepare");
  if(requiresTerms&&body.termsVersion!==USAGE_TERMS_VERSION)return json({code:"terms_required"},428);
  if(body.action==="prepare"){
    if(validateDraftAnswers(answers,attributes,commonQuestions).length)return json({code:"incomplete"},400);
    const res=json({questions:chooseAdditional(answers,attributes).map(({id,text,options})=>({id,text,options}))});
    if(!local&&!isV3Token(request.cookies.get(V3_COOKIE)?.value))res.cookies.set(V3_COOKIE,newV3Owner(),{
      httpOnly:true,secure:true,sameSite:"lax",path:"/",maxAge:V3_COOKIE_AGE
    });
    return res;
  }
  if(body.action!=="generate"&&body.action!=="lookup"&&!debug)return json({code:"unknown_action"},400);
  const scoringStarted=performance.now();
  if(validateInput(answers,attributes).length)return json({code:"incomplete"},400);
  const scored=scoreEvaluation(answers,attributes);
  try{
    if(!local){
      const token=request.cookies.get(V3_COOKIE)?.value;
      if(!isV3Token(token))return json({code:"owner_missing"},409);
      const lookup=body.action==="lookup";
      const result=await persistentV3Result(request,scored,token,lookup,Math.round(performance.now()-scoringStarted),
        lookup?undefined:{version:USAGE_TERMS_VERSION,recordedAt:new Date().toISOString()},cleanAttribution(body.attribution));
      return "url" in result?json({resultUrl:result.url,...("report" in result?{report:result.report}:{})}):
        json({code:result.code},result.status);
    }
    return json(await generateAiReport(analyzeEvaluation(scored),{force:debug&&body.force===true,cacheOnly:body.action==="lookup",withKnowledge:!debug||body.withKnowledge!==false,dataSource:debug?"test":"local"}));
  }
  catch(err){
    if(err instanceof AiFailure){
      const status=err.code==="not_cached"?404:err.code==="not_configured"?503:err.code==="timeout"?504:502;
      return json({code:err.code,...(err.code==="not_configured"?{providerCalled:false}:{})},status);
    }
    return json({code:"generation_failed"},500);
  }
}
