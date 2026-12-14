import "server-only";
import { answerObservations, matches, prohibited, REPORT_SECTIONS, type AiReport, type Section } from "./ai-report";
import { type Evaluation } from "./engine";
import { V3_VERSION } from "./questions";
import { knowledge } from "./knowledge";

export const COMPACT_VERSION="v3_compact_5";
export type Claim={id:string;kind:"A"|"B"|"C";summary:string;evidenceIds:string[];knowledgeIds:string[];counterIds:string[]};
export type CompactReport=Pick<AiReport,"sections"|"blindSpot"|"topics">&{claims:Claim[]};
const str={type:"string"};
const arr=(items:object)=>({type:"array",items});
const obj=(properties:Record<string,object>)=>({type:"object",properties,required:Object.keys(properties),additionalProperties:false});
const enumOf=(...values:string[])=>({type:"string",enum:values});
const section=obj({text:str,analysisIds:arr(str)});
export const compactSchema=obj({
  claims:arr(obj({id:str,kind:enumOf("A","B","C"),summary:str,evidenceIds:arr(str),knowledgeIds:arr(str),counterIds:arr(str)})),
  sections:obj(Object.fromEntries(REPORT_SECTIONS.map(k=>[k,section]))),
  blindSpot:{anyOf:[obj({title:str,text:str,analysisId:str}),{type:"null"}]},topics:arr(section)
});

const always=["q1","q2","q3","q4","q5","q6","q7","q8","q9"];
export function compactInput(e:Evaluation,withKnowledge:boolean){
  const eligible=e.rules.filter(r=>r.fired);
  const allowed=new Set([...eligible.map(r=>r.id),...knowledge.filter(k=>/^P[1-5]$/.test(k.id)||eligible.length&&k.id.startsWith("AUX-")).map(k=>k.id)]);
  const rules=new Map(e.rules.map(r=>[r.id,r]));
  const conditions=(items:{id:string;result:string;label:string}[])=>items.map(c=>[c.id,c.result,c.label]);
  return {
    versions:{questions:V3_VERSION,logic:e.logicVersion,knowledge:null,prompt:COMPACT_VERSION},
    attributes:Object.fromEntries(Object.entries(e.attributes).filter(([,v])=>v)),
    observations:answerObservations(e).filter(o=>o.state!=="not_asked").map(({id,question,meaning,state,multiple,purpose})=>({id,question,answer:meaning,state,...(multiple?{multiple:true}:{}),...(purpose?{purpose}:{})})),
    style:{status:e.style.status,main:e.style.main?.name??null,roles:e.style.stages.map(({id,role,style})=>[id,role,style?.name??null])},
    themes:e.themes.map(({id,name,score,valid,questions})=>({id,name,score,valid,questions})),
    domains:e.domains.map(({name,score,coverage,ids})=>({name,score,coverage,ids})),
    ...(withKnowledge?{
      knowledge:knowledge.filter(k=>allowed.has(k.id)).map(({id,title,originalInsight,hypothesis,detection,counterEvidence,limitations,prescription,example,principles})=>
        ({id,title,originalInsight,hypothesis,detection,counterEvidence,limitations,prescription,...(example?{example}:{}),principles})),
      eligible:eligible.map(r=>({id:r.id,required:conditions(r.conditions),counter:conditions(r.counter),limits:r.unknowns,interpretation:r.review,priority:r.priority})),
      excluded:knowledge.filter(k=>k.id.startsWith("TR-")&&!allowed.has(k.id)).map(k=>{
        const r=rules.get(k.id);
        return {id:k.id,title:k.title,status:r?.status??k.status,reason:r?.reasons[0]??k.limitations,
          ...(r?{notSatisfied:conditions(r.conditions.filter(c=>c.result!=="yes")),counter:conditions(r.counter.filter(c=>c.result==="yes")),limits:r.unknowns}: {})};
      })
    }:{})
  };
}
type Input=ReturnType<typeof compactInput>;
export function reviewInput(input:Input,report:CompactReport){
  const ids=new Set([...always,...report.claims.flatMap(c=>[...c.evidenceIds,...c.counterIds]),
    ...(input.eligible??[]).flatMap(r=>[...r.required,...r.counter].map(c=>c[0]))]);
  return {
    attributes:input.attributes,style:input.style,report,
    scores:{themes:input.themes.map(t=>[t.name,t.score,t.valid]),domains:input.domains.map(d=>[d.name,d.score,d.coverage])},
    // Even uncited answers can contradict a claim. Keep all answers, but only expand relevant questions.
    observations:input.observations.map(({id,question,answer,state,multiple,purpose})=>({id,answer,state,...(ids.has(id)?{question,multiple,purpose}:{})})),
    knowledge:input.knowledge,eligible:input.eligible,excluded:input.excluded
  };
}
export function compactPrompt(withKnowledge:boolean){
  return `経営者向けの社長カルテを、入力を事実資料として作る。全回答を先に横断し、商品・顧客獲得・価値伝達・採算・意思決定・組織の関係を比較。目標、放置時の影響、波及、根拠の強さで優先順位をつける。比較過程は出力しない。
Aは回答上の事実、Bは適用可能な実学による仮説、Cは回答横断仮説。claimsは根拠再掲でなく、短い見立てと影響を1〜2文で表す。B/Cは異なる実回答2件以上。集計値は独立の根拠ではない。Bは実学の必須設問をすべて引用し、既知の反証材料をcounterIdsに残す。未確認事項は断定せず、重要なものだけ公開文の留保や面談論点にする。
${withKnowledge?"BのTRはeligibleのみ。P・AUXは補助。CはP1〜P5の原則を参照し、TR・AUXは参照しない。excludedの知見は、言い換え・Cへの移し替えでも適用禁止。検知・反証・適用限界を照らす。":"A/Cのみ。実学IDは使わない。"}
未回答・不明・対象外・未選択は否定の証拠ではない。「も」「一部」から別の事実の存在を補わない。Q21で裏づけのない見込みを把握しても、裏づけのある売上が含まれるか、両者が混在するかは別途確認する。この区別を本文だけでなくclaimsでも守る。Q17とその他の複数回答を排他的に扱わない。Q6の過去の出来事は現在の在籍を示さない。Q31/Q33は社員本人の理解を保証しない。Q34の取りまとめは成果責任と同義でない。
summaryはQ7の貢献、Q8の思考特性、Q9の成長志向を別軸として統合し、能力評価と扱わない。balanceは7領域グラフの読みどころ、assessmentは16テーマと目標を結び、今優先する論点を示す。strength/cautionは行動と会社状態の関係。blindSpotは根拠の強いB/Cを最大1つ、なければnull。topicsは1〜2件の検証質問。未確認事例は「該当例があれば」と条件を示し、変化や出来事を前提にしない。妥当な質問がなければ空配列。各公開文の根拠をanalysisIdsで結ぶ。
公開文は、主語と場面を明確にし、自然な日本語で結論から伝える。要点を損なわず、おおむね120〜250字/段落。サマリーはタイプの再紹介や回答3件の読み上げで終えず、経営者の持ち味が成果や次の成長にどう関係するかを示す。7領域と16テーマでは高低を列挙せず、目標に対して何が先行し、何が追いついていないか、どこを確かめると判断が変わるかを書く。グラフが示す実践状況と事業の成果を混同しない。無料診断は論点と判断の方向まで。実行計画・手順・期限は要求しない。抽象語・曖昧な主語・一般論・繰り返しを避け、当人の事業場面が浮かぶ言葉で書く。能力・内心の断定、内部ID、根拠のない称賛や統計は禁止する。`;
}

export function reportShape(value:unknown):value is CompactReport { return matches(compactSchema,value); }
const normalized=(s:string)=>s.replace(/[\s\p{P}]/gu,"");
export function checkClaims(claims:Claim[],input:Pick<Input,"observations"|"knowledge"|"eligible">):boolean {
  const answered=new Set(input.observations.filter(o=>o.state==="answered").map(o=>o.id));
  const ids=new Set(claims.map(c=>c.id));
  if(!ids.size||ids.size>16||ids.size!==claims.length)return false;
  for(const c of claims){
    const evidence=new Set(c.evidenceIds), counter=new Set(c.counterIds);
    if(!c.id.trim()||!c.summary.trim()||evidence.size!==c.evidenceIds.length||counter.size!==c.counterIds.length||
       evidence.size<(c.kind==="A"?1:2)||[...evidence,...counter].some(id=>!answered.has(id)))return false;
    const trs=c.knowledgeIds.filter(id=>id.startsWith("TR-"));
    if(c.knowledgeIds.some(id=>!input.knowledge?.some(k=>k.id===id))||
       (c.kind==="A"&&c.knowledgeIds.length)||
       (c.kind==="C"&&input.knowledge&&(input.knowledge.some(k=>/^P[1-5]$/.test(k.id))&&!c.knowledgeIds.length||c.knowledgeIds.some(id=>!/^P[1-5]$/.test(id))))||
       (c.kind==="B"&&(!trs.length||trs.some(id=>!input.eligible?.some(k=>k.id===id&&k.required.every(([qid])=>evidence.has(qid)))))))return false;
  }
  return true;
}
export function checkReport(r:CompactReport,input:Input):boolean {
  if(!checkClaims(r.claims,input))return false;
  const ids=new Map(r.claims.map(c=>[c.id,c]));
  const validSection=(s:Section)=>s.analysisIds.length>0&&s.analysisIds.every(id=>ids.has(id));
  return Object.values(r.sections).every(validSection)&&r.topics.length<=3&&r.topics.every(validSection)&&
    (!r.blindSpot||!!ids.get(r.blindSpot.analysisId)&&ids.get(r.blindSpot.analysisId)?.kind!=="A");
}
const targetNames=[...REPORT_SECTIONS,"blindSpot","blindSpotTitle"] as const;
type Target=typeof targetNames[number];
type TopicVerdict={target:"topic-1"|"topic-2";decision:"keep"|"drop";reason:string};
const issueTarget=enumOf(...targetNames,"global");
const violationKinds=["fabricated_evidence","answer_contradiction","ignored_counterevidence","unverified_fact","ineligible_knowledge","fabricated_score_or_type"] as const;
type Note={target:Target|"global";reason:string};
type Violation=Note&{kind:typeof violationKinds[number];evidenceIds:string[]};
type Verdict={safety:{decision:"pass"|"block";violations:Violation[]};editorial:Note[];topics:TopicVerdict[]};
const safetySchema=obj({decision:enumOf("pass","block"),violations:arr(obj({target:issueTarget,kind:enumOf(...violationKinds),reason:str,evidenceIds:arr(str)}))});
const editorialSchema=arr(obj({target:issueTarget,reason:str}));
const topicSchema=arr(obj({target:enumOf("topic-1","topic-2"),decision:enumOf("keep","drop"),reason:str}));
export const compactReviewSchema=obj({safety:safetySchema,editorial:editorialSchema,topics:topicSchema});
export const compactReviewPrompt=`本文の根拠審査（safety）、編集の評価（editorial）、面談質問（topics）を独立に返す。
safetyは公開可否。根拠の捏造、回答との矛盾、重要な反証の無視、未確認の事実や因果を事実として断定、除外知見の適用、スコア・タイプ捏造をすべて点検。違反箇所の具体的な主張と問題をreasonに書き、関連する根拠IDがあればevidenceIdsへ。違反が1件でもあればblock。違反なしならpass、violationsは空。仮説が観測に基づき条件付きなら許容し、提案や質問を事実の断定と混同しない。
editorialは公開可否と無関係。回答の読み上げ、数値の羅列、抽象的な表現、単純な重複、提言に対する具体策の説明不足などをここだけに記す。無料診断に詳細な施策や実行手順は要求しない。これらだけでsafetyをblockにしない。
topicsは各質問のkeep/dropと理由。未確認の出来事を前提にする、誘導する、根拠に反する質問はdrop。盲点を深掘りする質問は重複ではない。質問だけの問題はsafetyに入れない。`;

function targets(r:CompactReport):Map<Target,string>{
  const entries: [Target,string][] = REPORT_SECTIONS.map(k=>[k,r.sections[k].text]);
  if(r.blindSpot)entries.push(["blindSpot",r.blindSpot.text],["blindSpotTitle",r.blindSpot.title]);
  return new Map(entries);
}
function referenced(r:CompactReport,topics:Section[]){
  const ids=new Set([...Object.values(r.sections).flatMap(s=>s.analysisIds),...topics.flatMap(s=>s.analysisIds)]);
  if(r.blindSpot)ids.add(r.blindSpot.analysisId);
  return {...r,claims:r.claims.filter(c=>ids.has(c.id)),topics};
}
export function screenTopics(r:CompactReport,input:Input):CompactReport|null{
  const body=referenced(r,[]);
  if(!checkReport(body,input))return null;
  const seen=new Set([...targets(body).values()].map(normalized));
  const topics=r.topics.filter(topic=>{
    const text=normalized(topic.text);
    if(!text||topic.text.length>420||prohibited.test(topic.text)||seen.has(text)||!checkReport(referenced(r,[topic]),input))return false;
    seen.add(text);
    return true;
  }).slice(0,2);
  return referenced(r,topics);
}
export function approveTopics(r:CompactReport,...verdicts:Verdict[]):CompactReport {
  return referenced(r,r.topics.filter((_,i)=>verdicts.every(v=>{
    const votes=v.topics.filter(t=>t.target===`topic-${i+1}`);
    return votes.length===1&&votes[0].decision==="keep"&&!!votes[0].reason.trim();
  })));
}
export function textIssues(r:CompactReport){
  const seen=new Set<string>(), editorial:Note[]=[], invalid:Target[]=[];
  for(const [target,text] of targets(r)){
    const sentences=[...new Set(text.split(/[。\n]/).map(normalized).filter(s=>s.length>=24))];
    if(!text.trim()||/\b(?:TR-\d+|AUX-\d+)\b|[８8][０0][０0](?:名|人|社)|偏差値|成功確率/i.test(text))invalid.push(target);
    else if(prohibited.test(text)||text.length>420||seen.has(normalized(text))||sentences.some(s=>seen.has(s)))
      editorial.push({target,reason:"表現、段落の長さ、または文章の重複を改善できる"});
    seen.add(normalized(text));
    sentences.forEach(s=>seen.add(s));
  }
  return {invalid,editorial};
}
export function readVerdict(value:unknown,r:CompactReport):Verdict|null {
  if(!value||typeof value!=="object"||Array.isArray(value))return null;
  const {safety,editorial,topics}=value as Verdict;
  if(!matches(safetySchema,safety))return null;
  const present=targets(r);
  const validNote=(note:Note)=>!!note.reason.trim()&&(note.target==="global"||present.has(note.target));
  if(safety.violations.some(issue=>!validNote(issue))||(safety.decision==="block"&&!safety.violations.length))return null;
  return {safety:{...safety,decision:safety.violations.length?"block" as const:safety.decision},
    editorial:matches(editorialSchema,editorial)?editorial.filter(validNote):[],
    topics:matches(topicSchema,topics)?topics:[]};
}
