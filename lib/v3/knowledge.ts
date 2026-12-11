import { registry } from "./knowledge-registry";
export const knowledge=registry?.records??[];
export const provisionalRules=registry?.rules??[];
export const questionPurposes=registry?.purposes??{};
export const getKnowledge=(id:string)=>knowledge.find(item=>item.id===id);
export const knowledgeStatus={
  ready:Boolean(registry),missingFile:registry?null:"V3_KNOWLEDGE_GZIP_BASE64",source:registry?.source??null,sourceHash:registry?.sourceHash??null,
  explanation:registry?"構造化実学を読込済み。回答根拠と反証を照合した経営上の仮説として扱います。":"構造化実学を利用できません。"
};
export type Condition={id:string;values:string[];mode?:"low"|"high";label:string};
export type Rule={id:string;title:string;conditions:Condition[];counter:Condition[];goals:string[];impact:number;scope:number;needsStaff:boolean;
  availability?:"hypothesis"|"interview-only";review?:string;unconfirmed?:string[]};
