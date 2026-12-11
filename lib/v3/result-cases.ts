import { commonQuestions, type Answers, type Attributes } from "./questions";
import { additionalQuestions, chooseAdditional, cleanAnswers } from "./engine";

export const caseAttributes:Attributes={employees:"11〜20名",revenue:"2〜5億円未満",years:"4〜7年"};
export const resultCases = [
  {id:"sales",title:"営業力が強いが、社員が営業を再現できていない経営者",expected:"TR-02",overrides:{q4:"1",q7:"2",q8:"1",q9:"5",q11:"1",q37:"1","sales-repeat":"1"},counter:{q37:"3"}},
  {id:"leader",title:"責任者を配置したが、判断が社長に集中する経営者",expected:"TR-06",overrides:{q5:"4",q6:["2"],q7:"5",q8:"4",q9:"5",q10:"3",q27:"1"},counter:{q27:"4"}},
  {id:"growth",title:"売上が伸びているが、組織能力が追いついていない経営者",expected:"TR-16",overrides:{q1:"1",q6:["1"],q7:"4",q8:"2",q9:"5",q10:"3",q27:"1",q34:"1"},counter:{q27:"4"}},
  {id:"investment",title:"見込み売上を前提に投資を進める経営者",expected:"TR-19",overrides:{q5:"7",q6:["7"],q7:"7",q8:"6",q9:"6",q19:"1",q21:"1","investment-fallback":"3"},counter:{"investment-fallback":"1"}},
  {id:"autonomy",title:"組織の自律性が高く、明確な問題が見当たらない経営者",expected:null,overrides:{q1:"2",q6:["2"],q7:"1",q8:"5",q9:"7"},counter:{}}
] as const;

export function fixtureValues(a:Answers):Answers {
  return Object.fromEntries(Object.entries(a).map(([id,value])=>{
    const q=[...commonQuestions,...additionalQuestions].find(q=>q.id===id);
    const encode=(v:string)=>q?.options[Number(v)-1]?.value??v;
    return [id,Array.isArray(value)?value.map(encode):q?.multiple?[encode(value)]:encode(value)];
  }));
}

export function resultCaseAnswers(id:string,counter=false):Answers {
  const scenario=resultCases.find(c=>c.id===id);
  if(!scenario)throw new Error("Unknown result case");
  const defaults:Answers=Object.fromEntries(commonQuestions.map(q=>[q.id,q.multiple?[q.id==="q2"?"7":q.id==="q3"?"11":"9"]:"4"]));
  const a=fixtureValues(Object.assign(defaults,{q1:"3",q4:"4",q5:"1",q7:"1",q8:"1",q9:"1",q10:"4",q11:"4",q12:"4",q13:"4",q14:"5",q15:"3",q16:"4",q17:"1",q18:"3",q19:"5"},scenario.overrides,counter?scenario.counter:{}));
  for(const q of chooseAdditional(a,caseAttributes))if(!a[q.id])a[q.id]=q.options.find(o=>o.label.includes("分からない"))?.value||q.options[0].value;
  return cleanAnswers(a,caseAttributes);
}
