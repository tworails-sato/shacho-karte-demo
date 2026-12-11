import "server-only";
import { additionalDefinitions, validateDraftAnswers, validAnswer } from "./answer-data";
export { emptyAttributes, validAnswer, type Draft } from "./answer-data";
import { V3_VERSION } from "./questions";
import { commonQuestions, styleDefinitions, themeDefinitions, answerLabel, type Answers, type Attributes, type Question } from "./questions";
import { knowledgeStatus, provisionalRules, getKnowledge as getSourceRule, type Condition } from "./knowledge";

const extra = (index:number,id:string,trigger:(a:Answers)=>boolean,goals:string[],reason:string): Question & {
  trigger: (a: Answers) => boolean; goals: string[]; reason: string;
} => ({
  ...additionalDefinitions[index], id, trigger, goals, reason
});
export const selected = (a: Answers, id: string, value: string) => Array.isArray(a[id]) ? a[id].includes(value) : a[id] === value;
export const additionalQuestions = [
  extra(0, "hire-load", a => selected(a, "q6", "1"), ["4", "5"], "実際の採用後に、社長の負担が変わったかを確認します。"),
  extra(1, "sales-repeat", a => ["1", "2", "3", "4"].some(v => selected(a,"q11",v)) && selected(a,"q7","2") && selected(a,"q4","1") && ["1","2"].includes(String(a.q37)), ["1", "4"], "営業方法を再現できない具体的な場面と、その対応を確認します。"),
  extra(2, "one-on-one", a => selected(a,"q6","4") && ["1","2"].includes(String(a.q14)), ["5"], "定期面談で次の行動を決める主体を確認します。"),
  extra(3, "right-hand", a => selected(a,"q6","3"), ["5"], "責任者が実際にいる場合だけ、その得意領域の判断を確認します。"),
  extra(4, "staff-motivation", a => selected(a,"q3","6") && selected(a,"q18","1"), ["5"], "主体性への悩みと、本人の志向を確認した事実を分けます。"),
  extra(5, "numbers-recheck", a => selected(a,"q17","1") && ["1","2"].includes(String(a.q38)), ["2", "4", "7"], "報告後に不足情報を追加で確認する頻度を確認します。"),
  extra(6, "venture-active", a => selected(a,"q6","5"), ["6"], "取り組む意向ではなく、現在も動いている事実を確認します。"),
  extra(7, "venture-resources", a => selected(a,"q6","5"), ["6"], "新規事業と既存事業の資源の重なりを確認します。"),
  extra(8, "price-review", a => selected(a,"q6","6"), ["2", "3"], "実際の変更後の検証だけを確認し、解約や価値の低下は推測しません。"),
  extra(9, "investment-fallback", a => selected(a,"q6","7") && selected(a,"q21","1"), ["2", "7"], "見込みに基づく投資があり、裏づけのない見込みも計画に入れている場合に、支出の見直し条件を確認します。"),
  extra(10, "decision-axis", a => selected(a,"q13","1") && !selected(a,"q13","4"), ["4", "5"], "数字を伝えることと、判断基準を具体例で共有することを分けて確認します。"),
  extra(11, "strategy-told", a => selected(a,"q8","1") && ["1","2"].includes(String(a.q33)) && ["1","2"].includes(String(a.q31)), ["1", "4", "5"], "戦略への関心だけでなく、伝達した事実を確認します。")
];
const allQuestions = [...commonQuestions, ...additionalQuestions];
const isUnobserved = (label:string) => /分からない|該当しない|機会がない|判断できる時期ではない|そのような場面はない|採用経験がない・関わっていない|最近そのような判断をしていない|比較できる状況にない/.test(label);
export function codedAnswers(answers: Answers): Answers {
  const entries: [string, string | string[]][] = [];
  for (const q of allQuestions) {
    const value = answers[q.id];
    if (!validAnswer(q, value)) continue;
    const encode = (v:string) => {
      const index = q.options.findIndex(o=>o.value===v);
      if (q.options[index].value !== q.options[index].label) return v;
      return isUnobserved(v) && v!=="いずれも該当しない" ? "unknown" : String(index+1);
    };
    entries.push([q.id,Array.isArray(value)?value.map(encode):encode(value)]);
  }
  return Object.fromEntries(entries);
}
export function chooseAdditional(raw: Answers, attributes: Attributes) {
  const answers=codedAnswers(raw);
  const noStaff = attributes.employees === "社員なし";
  return additionalQuestions.filter(q => q.trigger(answers) && !(noStaff && !["venture-active","venture-resources","price-review","investment-fallback"].includes(q.id)))
    .map((q, order) => {
      const rule = provisionalRules.find(r => r.conditions.some(c => c.id === q.id) || (r.id === "TR-02" && q.id === "sales-repeat"));
      const matched = rule?.conditions.filter(c => /^q\d+$/.test(c.id) && check(c,answers) === "yes").length || 0;
      const decidable=rule?.availability==="hypothesis" && rule.conditions.every(c=>c.id===q.id||(/^q\d+$/.test(c.id)&&check(c,answers)==="yes"));
      return { ...q, order, selectionScore: (decidable?200:0) + (q.goals.includes(String(answers.q5)) ? 100 : 0) + matched * 10 + (rule?.impact || 0), selectedReason: q.reason + (q.goals.includes(String(answers.q5)) ? " 本人の目標と関連が強いため優先しました。" : " 既存回答の事実を追加確認するため選びました。") };
    }).sort((a,b) => b.selectionScore - a.selectionScore || a.order-b.order).slice(0,2);
}

export function validateInput(answers: Answers, attributes: Attributes, complete = true): string[] {
  const errors=validateDraftAnswers(answers,attributes);
  return errors.length||!complete?errors:validateDraftAnswers(answers,attributes,[...commonQuestions,...chooseAdditional(answers,attributes)]);
}
export function cleanAnswers(answers: Answers, attributes: Attributes): Answers {
  const allowed = new Set([...commonQuestions, ...chooseAdditional(answers,attributes)].map(q => q.id));
  return Object.fromEntries(Object.entries(answers).filter(([id]) => allowed.has(id)));
}
export function classifyStyle(raw: Answers) {
  const answers=codedAnswers(raw);
  const stages=["q7","q8","q9"].map((id,i)=>({id,role:["過去の貢献","経営課題への思考特性","今後の成長志向"][i],style:styleDefinitions.find((_,index)=>answers[id]===String(index+1))??null}));
  const [past,thinking,future]=stages.map(s=>s.style);
  const aligned=thinking&&thinking.id===future?.id?thinking:null;
  return {status:past?"contribution" as const:aligned?"orientation" as const:thinking||future?"traits" as const:"pending" as const,
    main:past??aligned,stages};
}
export function publicStyle(style:ReturnType<typeof classifyStyle>){
  const {main,status,stages}=style;
  return {
    style:main?{id:main.id,name:main.name,description:main.description}:null,
    styleStatus:status,
    styleTraits:stages.filter(stage=>stage.id!=="q7"&&stage.style).map(stage=>({role:stage.role,name:stage.style!.name.replace(/タイプ$/,"")}))
  };
}
export function scoreThemes(answers: Answers) {
  return themeDefinitions.map(theme => {
    const scores = theme.questions.map(id=>answers[id]).filter((v): v is string => typeof v === "string" && /^[1-4]$/.test(v));
    return { ...theme, score: scores.length ? Math.round(scores.reduce((sum,v)=>sum+Number(v),0)/scores.length*100)/100 : null,
      valid: scores.length, unknown: theme.questions.filter(id=>answers[id]==="unknown").length,
      noOpportunity:theme.questions.filter(id=>answers[id]==="no-opportunity").length,
      notApplicable: theme.questions.filter(id=>answers[id]==="na").length,
      missing: theme.questions.filter(id=>!answers[id]).length };
  });
}
function kind(id: string) {
  if(id==="q1")return "business-performance";
  if(id==="q6")return "actual-event";
  if(id==="q5")return "goal";
  if(id==="q2")return "intention";
  if(id==="q3")return "self-recognized-issue";
  if(/^q(7|8|9)$/.test(id))return "style";
  if(/^q(1[0-9])$/.test(id))return "behavior";
  if(/^q/.test(id))return "company-state";
  return "additional-fact";
}
function check(condition: Condition, answers: Answers): "yes" | "no" | "unknown" {
  const answer = answers[condition.id];
  if (!answer || condition.id.startsWith("unobserved:") || answer === "unknown" || answer === "na" || answer === "no-opportunity") return "unknown";
  if (Array.isArray(answer)&&!condition.values.some(v=>answer.includes(v))) {
    return condition.id==="q6"&&answer.includes("9") ? "no" : "unknown";
  }
  return condition.values.some(v=>selected(answers,condition.id,v)) ? "yes" : "no";
}
export function detectRules(raw: Answers, attributes: Attributes) {
  const answers=codedAnswers(raw);
  return provisionalRules.map(rule => {
    const conditions = rule.conditions.map(c=>({...c, result:check(c,answers), kind:kind(c.id), answer:answerLabel(c.id,raw[c.id],additionalQuestions)}));
    const counter = rule.counter.map(c=>({...c,result:check(c,answers)}));
    const kinds = new Set(conditions.filter(c=>c.result==="yes").map(c=>c.kind));
    const staffUnavailable = ["q27","q28","q31","q33","q34","q37"].every(id=>answers[id]==="na");
    const blocked = (rule.needsStaff && (attributes.employees === "社員なし" || staffUnavailable)) || rule.conditions.some(c=>answers[c.id]==="na"||answers[c.id]==="no-opportunity");
    const needsTiming = selected(answers,"q6","4") && selected(answers,"q14","6") && rule.id==="TR-12";
    const counterFound = counter.some(c=>c.result==="yes");
    const matched = !blocked && !needsTiming && !counterFound && kinds.size>=2 && conditions.every(c=>c.result==="yes");
    const unknowns=conditions.filter(c=>c.result==="unknown").map(c=>c.label);
    const source=getSourceRule(rule.id);
    const fired=matched && rule.availability==="hypothesis" && !!source?.originalInsight;
    const reasons = [blocked ? "適用対象外の回答・属性により除外" : "", needsTiming ? "過去1年の面談実施と現在の状況が異なるため時期を確認" : "", counterFound ? "反証条件に該当" : "",
      ...conditions.filter(c=>c.result!=="yes").map(c=>`${c.label}：${c.result==="unknown" ? "未確認" : "条件非該当"}`),
      kinds.size<2 ? "独立した種類の根拠が2種類未満" : "", rule.availability==="interview-only" ? "原本照合の結果、現行設問で必要事実を取得できないため面談用" : ""].filter(Boolean);
    const priority={goalRelated:rule.goals.includes(String(answers.q5))?1:0,impact:rule.impact,scope:rule.scope,evidenceStrength:conditions.filter(c=>c.result==="yes").length};
    const status=blocked?"notApplicable":counterFound?"suppressed":fired?"fired":needsTiming||rule.availability==="interview-only"||unknowns.length?"pending":"noMatch";
    return { ...rule, conditions, counter, matched, fired, status, independentKinds:[...kinds], reasons, priority,
      source, unknowns:[...unknowns,...(rule.unconfirmed||[])],
      rank: conditions.filter(c=>c.result==="yes").length*100 + (rule.goals.includes(String(answers.q5))?40:0) + rule.impact*5+rule.scope };
  }).sort((a,b)=>Number(b.fired)-Number(a.fired)||Number(b.matched)-Number(a.matched)||b.priority.goalRelated-a.priority.goalRelated||b.priority.impact-a.priority.impact||b.priority.scope-a.priority.scope||b.priority.evidenceStrength-a.priority.evidenceStrength||a.id.localeCompare(b.id));
}
export const domains = [
  {name:"戦略設計",description:"強みとリスクを踏まえ、方向を決める",ids:["advantage","risk","decision","management"],color:"#20796f"},
  {name:"市場開拓",description:"市場の動きと顧客の反応を事業に活かす",ids:["market","customer","venture"],color:"#2c6f92"},
  {name:"変革推進",description:"需要の変化に応じ、新しい取り組みを試す",ids:["market","scale","venture","decision"],color:"#895b8c"},
  {name:"ブランディング",description:"選ばれる理由を把握し、発信と実態をつなぐ",ids:["advantage","social","branding","customer"],color:"#a05263"},
  {name:"実行推進",description:"投資・運用・施策を実行し、結果を見直す",ids:["investment","function","decision"],color:"#996121"},
  {name:"組織づくり",description:"社員が役割を持ち、判断できる体制をつくる",ids:["function","internal","organization","management"],color:"#526991"},
  {name:"収益構造",description:"採算と投資を把握し、需要増に備える",ids:["profitability","investment","scale"],color:"#48763e"}
];
export function scoreDomains(themes:ReturnType<typeof scoreThemes>) {
  return domains.map(domain=>{
    const measured=themes.filter(t=>domain.ids.includes(t.id)&&t.valid===t.questions.length&&t.score!==null);
    return {...domain,coverage:measured.length,score:measured.length===domain.ids.length?
      measured.reduce((sum,t)=>sum+t.score!,0)/measured.length:null};
  });
}
export const V3_LOGIC_VERSION = "v3_ai_audit_1";
export const V3_QUESTION_VERSION = V3_VERSION;
export function scoreEvaluation(answers: Answers, attributes: Attributes) {
  const additional=chooseAdditional(answers,attributes);
  const allowed=new Set([...commonQuestions,...additional].map(q=>q.id));
  const cleaned=Object.fromEntries(Object.entries(answers).filter(([id])=>allowed.has(id)));
  const themes=scoreThemes(cleaned);
  return {answers:cleaned,codes:codedAnswers(cleaned),attributes,themes,additional};
}
export type ScoredEvaluation=ReturnType<typeof scoreEvaluation>;
export function analyzeEvaluation(scored: ScoredEvaluation) {
  return {...scored,style:classifyStyle(scored.answers),domains:scoreDomains(scored.themes),rules:detectRules(scored.answers,scored.attributes),knowledgeStatus,logicVersion:V3_LOGIC_VERSION};
}
export function evaluate(answers: Answers, attributes: Attributes) {return analyzeEvaluation(scoreEvaluation(answers,attributes));}
export type Evaluation = ReturnType<typeof evaluate>;
