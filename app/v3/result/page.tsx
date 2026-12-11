import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { auditRoot, runIdPattern } from "@/lib/v3/ai-audit";
import type { PublicReport } from "@/lib/v3/ai-provider";
import V3ResultView from "../V3ResultView";
import ResultClient from "./ResultClient";

export default async function ResultPage({searchParams}:{searchParams:Promise<{run?:string;layout?:string}>}){
  const {run,layout}=await searchParams;
  if(run===undefined)return <ResultClient/>;
  const host=(await headers()).get("host")??"";
  if(process.env.NODE_ENV!=="development"||!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)||!runIdPattern.test(run))notFound();
  const dir=join(auditRoot(),run);
  const saved=await (async()=>{
    const outcome=JSON.parse(await readFile(join(dir,"outcome.json"),"utf8"));
    if(outcome.outcome!=="accepted"||outcome.validation!=="programmatic")return null;
    return JSON.parse(await readFile(join(dir,"accepted.preview.json"),"utf8")) as PublicReport;
  })().catch(()=>null);
  if(!saved)notFound();
  return layout==="mobile"?<div className="v3-mobile-preview"><V3ResultView report={saved}/></div>:<V3ResultView report={saved}/>;
}
