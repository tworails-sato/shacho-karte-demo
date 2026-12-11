import { styleDefinitions, V3_VERSION } from "./questions";
import type { ScoredEvaluation } from "./engine";

export const DASHBOARD_VERSION="v3_dashboard_1";
export const powerDefinitions=[
  {id:"business",name:"ビジネスモデル力",color:"#08776e",themes:["profitability","market","scale","advantage"]},
  {id:"market",name:"市場開発力",color:"#27638b",themes:["customer","branding","social","venture"]},
  {id:"organization",name:"組織構築力",color:"#84507a",themes:["investment","function","internal","organization"]},
  {id:"management",name:"経営推進力",color:"#8b5b23",themes:["decision","management","risk","continuity"]},
] as const;
export function scoreStyles(codes:ScoredEvaluation["codes"]){
  const axes=[["q7",40],["q8",30],["q9",30]] as const;
  const valid=axes.flatMap(([qid,weight])=>{
    const value=codes[qid];
    return typeof value==="string"&&/^[1-7]$/.test(value)?[{index:Number(value)-1,weight}]:[];
  });
  const total=valid.reduce((sum,v)=>sum+v.weight,0);
  const scores=styleDefinitions.map(({id,name,copy},index)=>{
    const points=valid.filter(v=>v.index===index).reduce((sum,v)=>sum+v.weight,0);
    return {id,name:name.replace(/タイプ$/,""),copy,points,score:total?points/total*100:null,index};
  });
  const ranked=scores.filter(v=>v.points>0).sort((a,b)=>b.points-a.points||valid.findIndex(v=>v.index===a.index)-valid.findIndex(v=>v.index===b.index));
  return {scores:scores.map(({index:_index,...s})=>s),main:ranked[0]?.id??null,sub:ranked[1]?.id??null,
    tied:ranked.filter(s=>s.points===ranked[0]?.points).map(s=>s.id),valid:valid.length};
}
export function scorePowers(themes:ScoredEvaluation["themes"]){
  return powerDefinitions.map(category=>{
    const rows=category.themes.map(id=>{
      const theme=themes.find(t=>t.id===id);
      if(!theme)throw new Error(`Missing theme: ${id}`);
      return {id,name:theme.name,score:theme.score};
    });
    const scores=rows.flatMap(t=>t.score===null?[]:[t.score]);
    const average=scores.length>=3?scores.reduce((sum,v)=>sum+v,0)/scores.length:null;
    const rank=average===null?null:average>=3.5?"A":average>=3?"B":average>=2.5?"C":average>=2?"D":"E";
    return {id:category.id,name:category.name,color:category.color,themes:rows,average,rank,coverage:scores.length};
  });
}
export function dashboardMetrics(e:ScoredEvaluation){
  return {styles:scoreStyles(e.codes),powers:scorePowers(e.themes)};
}
export type DashboardMetrics=ReturnType<typeof dashboardMetrics>;
export function comparisonRecord(e:ScoredEvaluation,metrics:DashboardMetrics,source:"local"|"test",completedAt:string,responseFingerprint:string){
  return {questionVersion:V3_VERSION,scoringVersion:DASHBOARD_VERSION,completedAt,source,responseFingerprint,comparisonEligible:false,
    attributes:e.attributes,styles:metrics.styles.scores.map(({id,score})=>({id,score})),
    themes:e.themes.map(({id,score})=>({id,score})),powers:metrics.powers.map(({id,average,coverage})=>({id,average,coverage}))};
}
