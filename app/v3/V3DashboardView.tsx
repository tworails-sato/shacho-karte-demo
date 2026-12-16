import { BookOpen, ChartNoAxesCombined, ChevronDown, Compass, Gem, Handshake, Lightbulb, ListOrdered, Network, Radar, Target, Telescope, TrendingUp, Users, Workflow, Wrench } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import type { DashboardDisplay, EvidenceDisplay } from "@/lib/v3/dashboard-report";
import InterviewForm from "./InterviewForm";
import { V3Booking } from "./V3Booking";
import V3PdfSave from "./V3PdfSave";
import ResultWatermark from "./ResultWatermark";
import {meetingOutcomes,paidProgramNote} from "@/lib/v3/next-step";

const styleIcons={strategy:Compass,sales:Handshake,value:Gem,execution:Wrench,people:Users,numbers:ChartNoAxesCombined,venture:Telescope};
const powerIcons={business:TrendingUp,market:Target,organization:Network,management:Workflow};
const score=(n:number)=>String(Math.round(n*100)/100);
const accent=(color:string)=>({"--dash-accent":color}) as CSSProperties;
function Meter({label,value,max}:{label:string;value:number;max:number}){
  return <meter className="v3-dash-meter" aria-label={label} min={0} max={max} value={value}/>;
}
function Heading({n,children}:{n:string;children:ReactNode}){
  return <h2 className="v3-dash-heading"><span>{n}</span>{children}</h2>;
}
function Evidence({items}:{items:EvidenceDisplay[]}){
  return <ul className="v3-dash-evidence" aria-label="根拠となる診断結果">{items.map(item=>
    <li key={`${item.kind}:${item.id}`} style={accent(item.color)}>{item.name}{item.kind!=="style"&&<small>{score(item.value)} / 4</small>}</li>
  )}</ul>;
}
import DetailedRadar from "./DetailedRadar";
const benefits=[
  [Radar,"診断結果と16テーマの詳しい解説"],
  [BookOpen,"経営実学から読み解く、自社の優先順位"],
  [ListOrdered,"回答とスコアに基づく、自社の現在地の解説"],
  [Compass,"経営スタイルに合った、今後の強化テーマや優先度の提言"]
] as const;
export default function V3DashboardView({report:r,replay,diagnosisId,feedbackHeader}:{report:DashboardDisplay;replay?:ReactNode;diagnosisId?:string;feedbackHeader?:ReactNode}){
  const main=r.styles.scores.find(s=>s.id===r.styles.main),sub=r.styles.scores.find(s=>s.id===r.styles.sub);
  const StyleIcon=main?styleIcons[main.id]:Compass;
  return <main className="v3-main v3-dashboard">
    {feedbackHeader}
    {replay&&<aside className="v3-warning">{replay}</aside>}
    <div className="v3-report-masthead"><span>社長カルテ</span><strong>経営診断結果</strong></div>
    {r.summary&&<><p className="v3-dash-note">約800名の経営者との接点を通じて、会社を成長させる過程での経験や試行錯誤から得た知見を体系化しました。社長カルテでは、これらの知見を「経営実学」と呼んでいます。</p>
      <section className="v3-dash-section"><Heading n="00">診断サマリー</Heading>
        <dl className="v3-summary-grid">{([["strength","これまでの成長を支えた力"],["challenge","次の成長に向けた課題"],["priority","今、優先すべきこと"]] as const).map(([k,v])=><div key={k}><dt>{v}</dt><dd>{r.summary![k]}</dd></div>)}</dl>
        <p>{r.summary.overview}</p></section></>}
    <section className="v3-dash-section v3-dash-type">
      <Heading n="01">経営スタイルの傾向</Heading>
      <div className="v3-dash-style">
        <div className="v3-dash-profile">
          <div className="v3-dash-profile-title"><span className="v3-icon"><StyleIcon size={38} aria-hidden/></span><div>
            <h1>{main?main.name+"の傾向":"判定に必要な回答が不足しています"}</h1>{main&&<p className="v3-dash-copy">{main.copy}</p>}
          </div></div>
          {sub&&<p className="v3-dash-sub">サブタイプ <strong>{sub.name}</strong></p>}
          {r.styles.tied.length>1&&<p className="v3-dash-note">同点の傾向：{r.styles.scores.filter(s=>r.styles.tied.includes(s.id)).map(s=>s.name).join("・")}</p>}
          {r.styles.valid===1&&<p className="v3-dash-note">有効回答1問のため参考判定です。</p>}
          <p className="v3-dash-persona">{r.profile}</p>
        </div>
        <div className="v3-dash-tendencies">
          <h3>経営スタイルの傾向</h3>
          <ul className="v3-dash-style-bars">{r.styles.scores.map(s=>{
            return <li key={s.id} data-highlight={s.id===main?.id?"main":s.id===sub?.id?"sub":undefined}><span>{s.name}{s.id===main?.id&&<b aria-label="メインタイプ">主</b>}{s.id===sub?.id&&<b aria-label="サブタイプ">副</b>}</span>
              {s.score!==null?<Meter label={s.name} value={s.score} max={100}/>:<span className="v3-dash-empty"/>}
              <strong>{s.score===null?"—":Math.round(s.score)}</strong></li>;
          })}</ul>
          <p className="v3-dash-note">経営スタイルの回答傾向で、能力点ではありません。0点は判定設問で選ばれなかったことを表します。</p>
        </div>
      </div>
    </section>
    <section className="v3-dash-section v3-dash-power-section">
      <Heading n="02">会社の4つの経営力</Heading>
      <p className="v3-dash-note">ランクは自己回答に基づく実践段階の参考評価で、他の受検者との比較ではありません。</p>
      <div className="v3-dash-powers">{r.powers.map(p=>{
        const Icon=powerIcons[p.id];
        return <article key={p.id} className="v3-dash-power" style={accent(p.color)}>
          <h3><Icon size={20} aria-hidden/>{p.name}</h3>
          <div className="v3-dash-score">{p.rank?<><strong>{p.rank}</strong><span>{score(p.average!)} <small>/ 4</small></span></>:<span>未評価</span>}</div>
          {p.average!==null&&<Meter label={p.name} value={p.average} max={4}/>}
          {p.coverage<4&&<p className="v3-dash-note">{p.coverage===3?"評価できた3テーマで判定":"判定に必要な3テーマに満たないため未評価"}</p>}
          <p>{r.powerComments[p.id]}</p>
        </article>;
      })}</div>
      <h3 className="v3-dash-radar-heading">16テーマのレーダーチャート</h3>
      <DetailedRadar powers={r.powers}/>
      <details className="v3-dash-details"><summary>16テーマの点数一覧<ChevronDown size={18} aria-hidden/></summary>
        <div>{r.powers.map(p=><div key={p.id} style={accent(p.color)}><strong>{p.name}</strong><dl>
          {p.themes.map(t=><div key={t.id}><dt>{t.name}</dt><dd>{t.score===null?"未評価":`${score(t.score)} / 4`}</dd></div>)}</dl></div>)}</div>
      </details>
      <p className="v3-dash-note">16テーマの詳しい読み解きや、今の経営フェーズにおける優先課題は、フィードバック面談で解説します。</p>
    </section>
    <section className="v3-dash-section">
      <Heading n="03">次の成長に向けた強みと課題</Heading>
      <div className="v3-dash-growth">{[
        {name:"さらに伸ばしたい強み",icon:TrendingUp,items:r.strengths},
        {name:"気をつけたいポイント",icon:Target,items:r.cautions}
      ].map(group=><div key={group.name}><h3 className="v3-dash-group"><group.icon size={19} aria-hidden/>{group.name}</h3>
        {group.items.map((item,i)=><article key={i} className="v3-dash-insight"><Evidence items={item.evidence}/><h4>{item.title}</h4><p>{item.text}</p></article>)}
      </div>)}</div>
    </section>
    <section className="v3-dash-section">
      <Heading n="04">{r.summary?"先人の知恵から見える、次の成長のヒント":"経営の盲点"}</Heading>
      {r.blindSpot?<><h3 className="v3-dash-group"><Lightbulb size={21} aria-hidden/>{r.blindSpot.title}</h3>
        <Evidence items={r.blindSpot.evidence}/><p>{r.blindSpot.text}</p></>:<p>ご回答の範囲では、優先して指摘できる盲点は見つかりませんでした。</p>}
      {r.advice&&<><details><summary>根拠となった回答</summary><dl>{r.advice.answers.map(a=><div key={a.question}><dt>{a.question}</dt><dd>{a.answer}</dd></div>)}</dl></details>
        {r.advice.example&&<div><h3>実際の事例</h3><dl>{([["challenge","課題"],["action","取り組み"],["outcome","結果"],["limits","適用時の注意"]] as const).map(([k,label])=>r.advice!.example![k]&&<div key={k}><dt>{label}</dt><dd>{r.advice!.example![k]}</dd></div>)}</dl></div>}
        <h3>自社で判断する際の着眼点</h3><p>{r.advice.application}</p></>}
    </section>
    {r.nextStep&&<section className="v3-dash-section v3-dash-next">
      <Heading n="05">次の一手</Heading>
      <p>{r.nextStep.paragraphs[0]}</p>
    </section>}
    <section className="v3-dash-section v3-dash-meeting">
      <Heading n="06">課題をどう乗り越えるか</Heading>
      {r.summary?<><p>{r.nextStep?"約30分の面談で、05の一手を実行に移すまでの道筋を一緒に組み立てます。同じような状況の経営者がどう乗り越えてきたかも、あわせてお伝えします。":"約30分の面談で、今回の結果を一緒に読み解きます。同じような状況の経営者がどう乗り越えてきたかも、あわせてお伝えします。"}</p>
      <div className="v3-summary-grid">{[["他の経営者は、どう乗り越えたのか","先人が試した選択肢と、自社に応用できる条件を見比べます。"],["今の経営判断は、このままでいいのか","いま進めている施策の前提と、見落としやすい点を確認します。"],r.nextStep?["その一歩を、どう進めるか","05の一手を、実際にどう動かすかを一緒に考えます。"]:["今、何に注力すべきなのか","目標から逆算し、先に取り組む課題を絞ります。"]].map(([h,p])=><div key={h}><h3>{h}</h3><p>{p}</p></div>)}</div>
      <h3>{r.nextStep?.emailSummary?"面談のあとに手元に残るもの":"今回の面談で整理できること"}</h3><ol className="v3-dash-topics">{r.topics.map((topic,i)=><li key={i}><span>0{i+1}</span><div>{r.nextStep?.emailSummary&&<strong>{meetingOutcomes[i]}</strong>}<p>{topic}</p></div></li>)}</ol>
      </>:<>
      <p className="v3-dash-meeting-intro">今回の診断結果の見方や背景を解説し、具体的にどの改善から着手するとよいか、一緒に優先順位を整理します。相談できることと面談で得られることは、以下をご確認ください。</p>
      <div className="v3-dash-meeting-grid">
        <div><h3>① 今回の結果から相談できること</h3><ol className="v3-dash-topics">{r.topics.map((topic,i)=><li key={i}><span>{String(i+1).padStart(2,"0")}</span>{topic}</li>)}</ol></div>
        <div><h3>② フィードバック面談で得られること</h3><ul className="v3-dash-benefits">{benefits.map(([Icon,text])=><li key={text}><Icon size={18} aria-hidden/>{text}</li>)}</ul></div>
      </div>
      </>}
    </section>
    {!feedbackHeader&&!replay&&<div className="v3-dash-cta">
      {diagnosisId?<V3Booking diagnosisId={diagnosisId}/>:<InterviewForm/>}
      <p className="v3-dash-note">{paidProgramNote}</p>
      {diagnosisId&&<V3PdfSave diagnosisId={diagnosisId}/>}
    </div>}
    <ResultWatermark/>
  </main>;
}
