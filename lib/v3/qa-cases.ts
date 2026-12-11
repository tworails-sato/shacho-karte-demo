import "server-only";
import { caseAttributes, fixtureValues, resultCaseAnswers, resultCases } from "./result-cases";
import { chooseAdditional, cleanAnswers } from "./engine";
import type { Answers, Attributes } from "./questions";

const noAttributes:Attributes={employees:"",revenue:"",years:""};
export const addedCases:{id:string;attributes:Attributes;overrides:Answers}[]=[
  {id:"solo",attributes:{...caseAttributes,employees:"社員なし"},overrides:{q27:"na",q28:"na",q31:"na",q33:"na",q34:"na",q37:"na"}},
  {id:"no-attributes",attributes:noAttributes,overrides:{}},
  {id:"no-events",attributes:caseAttributes,overrides:{q6:["9"],q12:["6"]}},
  {id:"many-unknowns",attributes:caseAttributes,overrides:Object.fromEntries(Array.from({length:19},(_,i)=>[`q${20+i}`,i%2?"na":"unknown"]))},
  {id:"style-gap",attributes:caseAttributes,overrides:{q7:"5",q8:"5",q9:"5",q27:"1",q34:"1",q31:"1",q33:"1"}},
  {id:"price-early",attributes:caseAttributes,overrides:{q6:["6"],q5:"3","price-review":"4"}},
  {id:"product-sales",attributes:{...noAttributes,revenue:"3,000万円未満",years:"1年未満"},overrides:{q7:"3",q8:"3",q9:"3",q5:"1",q3:["1"],q24:"1",q32:"4",q36:"4",q30:"1"}}
];
export function qaCase(id:string,counter=false){
  if(resultCases.some(c=>c.id===id))return {answers:resultCaseAnswers(id,counter),attributes:caseAttributes};
  const c=addedCases.find(item=>item.id===id);
  if(!c)return null;
  const answers={...resultCaseAnswers("autonomy"),...fixtureValues(c.overrides)};
  for(const q of chooseAdditional(answers,c.attributes))if(!answers[q.id])answers[q.id]=q.options.find(o=>o.label.includes("分からない"))?.value??q.options[0].value;
  return {answers:cleanAnswers(answers,c.attributes),attributes:c.attributes};
}
