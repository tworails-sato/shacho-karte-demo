import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import type { Condition,Rule } from "./knowledge";

type RecordEntry={
  id:string;title:string;originalInsight:string|null;hypothesis:string|null;detection:string|null;
  counterEvidence:string|null;limitations:string|null;prescription:string|null;example:string|null;
  principles:string[];status:string;raw?:string;
};
type Registry={source:string;sourceHash:string;records:RecordEntry[];rules:Rule[];purposes:Record<string,string>};
const requiredIds=[...Array.from({length:5},(_,i)=>`P${i+1}`),
  ...Array.from({length:20},(_,i)=>`TR-${String(i+1).padStart(2,"0")}`),
  ...Array.from({length:4},(_,i)=>`AUX-0${i+1}`)];
function loadRegistry():Registry|null {
  try {
    const packed=process.env.V3_KNOWLEDGE_GZIP_BASE64;
    const raw=packed?gunzipSync(Buffer.from(packed.trim(),"base64"),{maxOutputLength:256_000}).toString("utf8"):
      process.env.NODE_ENV==="production"?"":readFileSync(join(process.cwd(),"lib/v3/knowledge-data.json"),"utf8");
    const registry=JSON.parse(raw) as Registry;
    if(!packed&&process.env.NODE_ENV!=="production"){
      registry.rules=JSON.parse(readFileSync(join(process.cwd(),"lib/v3/knowledge-rules.private.json"),"utf8"));
      registry.purposes=JSON.parse(readFileSync(join(process.cwd(),"lib/v3/question-purpose.json"),"utf8"));
    }
    const textFields=["originalInsight","hypothesis","detection","counterEvidence","limitations","prescription","example"] as const;
    if(!/^[0-9a-f]{64}$/.test(registry.sourceHash)||!Array.isArray(registry.records)||registry.records.length!==requiredIds.length||
      !requiredIds.every(id=>registry.records.filter(r=>r?.id===id).length===1)||
      registry.records.some(r=>typeof r.title!=="string"||!r.title.trim()||typeof r.status!=="string"||
        !textFields.every(k=>r[k]===null||typeof r[k]==="string")||
        !Array.isArray(r.principles)||r.principles.some(p=>!/^P[1-5]$/.test(p))))return null;
    const conditions=(items:Condition[])=>Array.isArray(items)&&items.every(c=>typeof c.id==="string"&&typeof c.label==="string"&&
      Array.isArray(c.values)&&c.values.every(value=>typeof value==="string")&&(!c.mode||["high","low"].includes(c.mode)));
    const ruleIds=requiredIds.filter(id=>id.startsWith("TR-")&&!["TR-03","TR-11","TR-20"].includes(id));
    if(!Array.isArray(registry.rules)||registry.rules.length!==ruleIds.length||!ruleIds.every(id=>registry.rules.filter(r=>r?.id===id).length===1)||
       registry.rules.some(r=>typeof r.title!=="string"||!conditions(r.conditions)||!conditions(r.counter)||!Array.isArray(r.goals)||
       !Number.isFinite(r.impact)||!Number.isFinite(r.scope)||typeof r.needsStaff!=="boolean")||
       !registry.purposes||Object.keys(registry.purposes).length!==50||Object.values(registry.purposes).some(p=>typeof p!=="string"))return null;
    return registry;
  }catch{return null;}
}
export const registry=loadRegistry();
