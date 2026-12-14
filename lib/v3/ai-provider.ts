import "server-only";
import { createHash } from "node:crypto";
import { mkdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { atomicWrite, openAudit } from "./ai-audit";
import { buildDashboard, dashboardInput, dashboardRequest, dashboardSchema, type DashboardDisplay } from "./dashboard-report";
import { comparisonRecord, dashboardMetrics, type DashboardMetrics } from "./dashboard";
import { publicStyle, type Evaluation } from "./engine";
import { knowledgeStatus } from "./knowledge";

type Failure="not_configured"|"not_cached"|"timeout"|"communication"|"provider_rejected"|"invalid_output"|"generation_failed"|"audit_failed"|"budget_stopped";
export class AiFailure extends Error {
  constructor(public readonly code:Failure){super(code);}
}
type Usage={input_tokens:number;output_tokens:number;total_tokens?:number;input_tokens_details?:{cached_tokens?:number;cache_write_tokens?:number};output_tokens_details?:{reasoning_tokens?:number}};
type ProviderResponse={model?:string;status?:string;usage?:Usage;output?:{content?:{type?:string;text?:string}[]}[]};
type Phase="generate";
type Call={phase:Phase;elapsedMs:number;inputBytes:number;maxInputTokens:number;maximumUsd:number;model?:string;usage?:Usage;status?:number;failure?:Failure;requestId?:string;receivedAt?:string};
type Audit=Awaited<ReturnType<typeof openAudit>>;
type LegacyReport={
  dashboard?:undefined;style:ReturnType<typeof publicStyle>["style"];
  styleStatus:ReturnType<typeof publicStyle>["styleStatus"];styleTraits:ReturnType<typeof publicStyle>["styleTraits"];
  sections:Record<"summary"|"balance"|"strength"|"caution"|"assessment",string>;
  domains:{name:string;description:string;score:number|null;color:string}[];
  themes:{name:string;score:number|null;unknown:number;notApplicable:number;noOpportunity:number;missing:number}[];
  blindSpot:{title:string;text:string;appliedKnowledge:boolean}|null;topics:string[];
};
type PublicReport=LegacyReport|{dashboard:DashboardDisplay};
type Result={report:PublicReport;providerCalled:true;cached:boolean};
const pending=new Map<string,Promise<Result>>();
const defaultCache=()=>resolve(".v3-private","ai-cache");
export type {LegacyReport,PublicReport};
// Reserve at the highest short-context input rate, including a 12-hour cache write.
const checkCost=(inTokens:number,outTokens:number)=>(inTokens*5+outTokens*10)/1e6;
type Budget={ceiling:number;used:number;onEstimate?:(call:Call)=>void};
function configured(cacheOnly:boolean){
  const key=process.env.OPENAI_API_KEY?.trim(),model=process.env.V3_AI_MODEL?.trim();
  if(!key||model!=="gpt-6.2-sol"||(!cacheOnly&&process.env.V3_AI_EXTERNAL_ALLOWED!=="1"))throw new AiFailure("not_configured");
  return {key,model};
}
type Config=ReturnType<typeof configured>;
async function durable(audit:Audit,file:string,value:string|Uint8Array){
  try{await audit.write(file,value);}catch{throw new AiFailure("audit_failed");}
}
async function call(config:Config,phase:Phase,instructions:string,input:unknown,schema:object,calls:Call[],transport:typeof fetch,audit:Audit|undefined,budget:Budget) {
  const started=Date.now();
  const maxOutput=4650;
  const bodyText=JSON.stringify({model:config.model,store:false,service_tier:"default",instructions,input:JSON.stringify(input),
    reasoning:{effort:"medium"},max_output_tokens:maxOutput,
    text:{format:{type:"json_schema",name:`karte_${phase}`,schema,strict:true}}});
  // The UTF-8 byte count plus framing allowance is intentionally more conservative than a tokenizer estimate.
  const inputBytes=Buffer.byteLength(bodyText),maxInputTokens=inputBytes+2048,maximumUsd=checkCost(maxInputTokens,maxOutput);
  const entry:Call={phase,elapsedMs:0,inputBytes,maxInputTokens,maximumUsd,model:config.model};
  if(maxInputTokens>272000||budget.used+maximumUsd>budget.ceiling)throw new AiFailure("budget_stopped");
  calls.push(entry);
  budget.used+=maximumUsd;
  budget.onEstimate?.(entry);
  try{
    const response=await transport("https://api.openai.com/v1/responses",{
      method:"POST",headers:{Authorization:`Bearer ${config.key}`,"Content-Type":"application/json"},
      body:bodyText,signal:AbortSignal.timeout(90_000),cache:"no-store",redirect:"error"
    });
    const raw=new Uint8Array(await response.arrayBuffer());
    // Preserve the unparsed provider response before inspecting status, usage or generated JSON.
    entry.receivedAt=new Date().toISOString();
    entry.status=response.status;
    entry.requestId=response.headers.get("x-request-id")??undefined;
    if(audit)await durable(audit,`${phase}.response.json`,raw);
    if(!response.ok)throw new AiFailure(response.status===408||response.status===504?"timeout":response.status>=500?"communication":"provider_rejected");
    let body:ProviderResponse;
    try{body=JSON.parse(new TextDecoder().decode(raw));}catch{throw new AiFailure("invalid_output");}
    if(!body||typeof body!=="object"||Array.isArray(body))throw new AiFailure("invalid_output");
    entry.model=body.model??config.model;
    entry.usage=body.usage;
    const u=body.usage;
    if(!u||!Number.isSafeInteger(u.input_tokens)||u.input_tokens<0||u.input_tokens>maxInputTokens||
       !Number.isSafeInteger(u.output_tokens)||u.output_tokens<0||u.output_tokens>maxOutput)throw new AiFailure("budget_stopped");
    budget.used+=checkCost(u.input_tokens,u.output_tokens)-maximumUsd;
    const contents=body.output?.flatMap(x=>x.content??[])??[];
    if(body.status!=="completed"||contents.some(c=>c.type==="refusal"))throw new AiFailure("generation_failed");
    const text=contents.filter(c=>c.type==="output_text").map(c=>c.text??"").join("");
    if(audit)await durable(audit,`${phase}.output.txt`,text);
    try{return JSON.parse(text) as unknown;}catch{throw new AiFailure("invalid_output");}
  }catch(err){
    const failure=err instanceof AiFailure?err:new AiFailure(err instanceof Error&&["AbortError","TimeoutError"].includes(err.name)?"timeout":"communication");
    entry.failure=failure.code;
    throw failure;
  }finally{
    entry.elapsedMs=Date.now()-started;
    if(audit)await durable(audit,`${phase}.metrics.json`,JSON.stringify(entry,null,2));
  }
}

export function assertV3GenerationConfigured(){
  const config=configured(false);
  if(!knowledgeStatus.ready)throw new AiFailure("not_configured");
  return config;
}
export async function generateV3Persistent(e:Evaluation,metrics:DashboardMetrics,transport:typeof fetch=fetch,library?:import("./library-fields").Entry[]){
  const config=assertV3GenerationConfigured();
  const started=performance.now();
  const base=dashboardInput(e,true,metrics);
  const input=library?(await import("./library")).applyLibrary(base,library):base,request=dashboardRequest(input,true);
  const promptMs=Math.round(performance.now()-started), calls:Call[]=[];
  const budget={ceiling:0.50,used:0};
  const generated=await call(config,"generate",request.instructions,request.input,dashboardSchema,calls,transport,undefined,budget);
  const validationStarted=performance.now();
  const dashboard=buildDashboard(generated,input,metrics);
  if(!dashboard)throw new AiFailure("invalid_output");
  const [measured]=calls;
  return {report:{dashboard},model:config.model,processing:{knowledgeVersions:"libraryVersions" in input?input.libraryVersions:knowledgeStatus.sourceHash,promptMs,apiMs:measured.elapsedMs,reasoningEffort:"medium" as const,
    validationMs:Math.round(performance.now()-validationStarted),usage:measured.usage,inputBytes:measured.inputBytes,
    conservativeUsd:budget.used,maximumUsd:measured.maximumUsd}};
}

export async function generateAiReport(e:Evaluation,{force=false,cacheOnly=false,withKnowledge=true,transport=fetch,
  cacheDir=defaultCache(),auditDir=process.env.V3_AI_AUDIT_DIR,maxUsd=0.45,onEstimate,onRun,dataSource="local"}:
  {force?:boolean;cacheOnly?:boolean;withKnowledge?:boolean;transport?:typeof fetch;cacheDir?:string;auditDir?:string;
    maxUsd?:number;onEstimate?:Budget["onEstimate"];onRun?:(id:string)=>void;dataSource?:"local"|"test"}={}):Promise<Result>{
  const config=configured(cacheOnly);
  const metrics=dashboardMetrics(e),input=dashboardInput(e,withKnowledge,metrics),request=dashboardRequest(input,withKnowledge);
  const fingerprint=createHash("sha256").update(JSON.stringify([Object.entries(e.answers).sort(),Object.entries(e.attributes).sort()])).digest("hex");
  const key=createHash("sha256").update(JSON.stringify([request,config.model,"medium","programmatic-v1",dataSource])).digest("hex");
  const cache=join(cacheDir,key+".json");
  if(!cacheOnly){
    const inFlight=pending.get(cache);
    if(inFlight)return inFlight;
  }
  const promise=(async()=>{
    if(!force){
      try{
        const stored=JSON.parse(await readFile(cache,"utf8")) as {report:PublicReport;providerCalled:boolean};
        if(stored.providerCalled===true&&stored.report?.dashboard)return {report:stored.report,providerCalled:true as const,cached:true};
      } catch {}
    }
    if(cacheOnly)throw new AiFailure("not_cached");
    if(!Number.isFinite(maxUsd)||maxUsd<=0||maxUsd>1)throw new AiFailure("budget_stopped");
    let audit:Audit;
    try{audit=await openAudit(auditDir);}catch{throw new AiFailure("audit_failed");}
    onRun?.(audit.id);
    const started=Date.now(),calls:Call[]=[];
    const budget={ceiling:maxUsd,used:0,onEstimate};
    const send=(phase:Phase,prompt:string,context:unknown,schema:object)=>call(config,phase,prompt,context,schema,calls,transport,audit,budget);
    let outcome:string="not_completed";
    const recordOutcome=()=>durable(audit,"outcome.json",JSON.stringify({outcome,validation:"programmatic",elapsedMs:Date.now()-started,conservativeUsd:budget.used,ceiling:budget.ceiling,calls},null,2));
    try{
      const generated=await send("generate",request.instructions,request.input,dashboardSchema);
      const dashboard=buildDashboard(generated,input,metrics);
      if(!dashboard)throw new AiFailure("invalid_output");
      const report:PublicReport={dashboard};
      await mkdir(cacheDir,{recursive:true,mode:0o700});
      await durable(audit,"accepted.preview.json",JSON.stringify(report));
      await durable(audit,"score-record.json",JSON.stringify(comparisonRecord(e,metrics,dataSource,new Date().toISOString(),fingerprint)));
      outcome="accepted";
      await recordOutcome();
      await atomicWrite(cache,JSON.stringify({providerCalled:true,report}));
      return {report,providerCalled:true as const,cached:false};
    }catch(err){
      outcome=err instanceof AiFailure?err.code:"generation_failed";
      throw err instanceof AiFailure?err:new AiFailure("generation_failed");
    }finally{
      if(outcome!=="accepted")await recordOutcome();
    }
  })();
  if(cacheOnly)return promise;
  pending.set(cache,promise);
  try{return await promise;}finally{pending.delete(cache);}
}
