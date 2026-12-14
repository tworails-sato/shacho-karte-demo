import "server-only";
import {registry} from "./knowledge-registry";
import type {Entry} from "./library-fields";
import type {dashboardInput} from "./dashboard-report";

export function seedLibrary(environment:string){
  if(!registry)throw new Error("Registry unavailable");
  const {rules,sourceHash}=registry;
  return registry.records.map(r=>({environment,id:r.id,revision:1,kind:r.id.startsWith("P")?"principle":r.id.startsWith("TR")?"core":"auxiliary",
    status:"active",fields:Object.fromEntries(["title","originalInsight","hypothesis","detection","counterEvidence","limitations","prescription"].map(k=>[k,r[k as keyof typeof r]??""])),
    original:{record:r,rule:rules.find(rule=>rule.id===r.id)??null,sourceHash}}));
}
export const related=(f:Entry["fields"])=>[...new Set((f.related??"").split(/[\s,、]+/).filter(Boolean))];
export function applyLibrary(base:ReturnType<typeof dashboardInput>,rows:Entry[]){
  if(!registry||!registry.records.every(record=>rows.some(r=>r.id===record.id)))throw new Error("Library not initialized");
  const byId=new Map(rows.map(r=>[r.id,r]));
  const selected=(base.knowledge??[]).filter(k=>byId.get(k.id)?.status==="active");
  const eligible=(base.eligible??[]).filter(k=>byId.get(k.id)?.status==="active");
  const anchors=new Set(eligible.map(k=>k.id));
  const additions=rows.filter(r=>r.status==="active"&&!registry!.records.some(k=>k.id===r.id)&&related(r.fields).some(id=>anchors.has(id)));
  const knowledge=selected.map(k=>{
    const f=byId.get(k.id)!.fields;
    return {...k,title:f.title,originalInsight:f.originalInsight||null,hypothesis:f.hypothesis||null,detection:f.detection||null,counterEvidence:f.counterEvidence||null,limitations:f.limitations||null,prescription:f.prescription||null,
      principles:k.principles.filter(id=>byId.get(id)?.status==="active")};
  });
  const extras=additions.filter(r=>r.kind!=="case").slice(0,3).map(({id,revision,fields:f})=>({id,revision,related:related(f).filter(k=>anchors.has(k)),insight:f.originalInsight,hypothesis:f.hypothesis,detection:f.detection,counter:f.counterEvidence,limits:f.limitations,proposal:f.prescription}));
  const cases=additions.filter(r=>r.kind==="case").slice(0,2).map(({id,revision,fields:f})=>({id,revision,related:related(f).filter(k=>anchors.has(k)),challenge:f.publicChallenge,action:f.publicAction,outcome:f.publicOutcome,limits:f.publicLimits}));
  return {...base,knowledge,eligible,extras,cases,libraryVersions:Object.fromEntries([...knowledge.map(k=>byId.get(k.id)!),...extras,...cases].map(r=>[r.id,r.revision]))};
}
