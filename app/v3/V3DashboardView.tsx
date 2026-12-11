import { BookOpen, ChartNoAxesCombined, ChevronDown, Compass, Gem, Handshake, Lightbulb, ListOrdered, Network, Radar, Target, Telescope, TrendingUp, Users, Workflow, Wrench } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import type { DashboardDisplay, EvidenceDisplay } from "@/lib/v3/dashboard-report";
import type { DashboardMetrics } from "@/lib/v3/dashboard";
import InterviewForm from "./InterviewForm";
import { V3Booking,V3Print } from "./V3Booking";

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
function DetailedRadar({powers}:{powers:DashboardDisplay["powers"]}){
  const themes=powers.flatMap(p=>p.themes.map(t=>({...t,color:p.color})));
  const point=(i:number,r:number)=>{
    const angle=Math.PI*i/8-Math.PI/2;
    return [260+Math.cos(angle)*r,176+Math.sin(angle)*r];
  };
  const shape=(r:number)=>themes.map((_,i)=>point(i,r).join(",")).join(" ");
  return <figure className="v3-dash-radar">
    <svg viewBox="0 0 520 352" role="img" aria-label="4カテゴリー別・16テーマのレーダーチャート">
      <title>16テーマのレーダーチャート</title>
      {[1,2,3,4].map(n=><polygon key={n} points={shape(n*29)} fill="none" stroke="#cbd9e1"/>)}
      {themes.map((t,i)=>{
        const [x,y]=point(i,116),[tx,ty]=point(i,129);
        const lines=t.name.endsWith("エンゲージメント")?[t.name.slice(0,-8),"エンゲージメント"]:
          t.id==="investment"?["組織力強化","への投資"]:[t.name];
        return <g key={t.id}><line x1={260} y1={176} x2={x} y2={y} stroke={t.color} strokeOpacity=".34"/>
          <text x={tx} y={ty+(lines.length===1?5:0)} textAnchor={Math.abs(tx-260)<8?"middle":tx<260?"end":"start"} fill={t.color}>
            {lines.map((line,j)=><tspan key={j} x={tx} dy={j?16:0}>{line}</tspan>)}</text></g>;
      })}
      {themes.every(t=>t.score!==null)&&<polygon points={themes.map((t,i)=>point(i,t.score!*29).join(",")).join(" ")} fill="#bcdfd8" fillOpacity=".65" stroke="#16786d" strokeWidth="2.5"/>}
      {themes.map((t,i)=>{
        if(t.score===null)return null;
        const next=themes[(i+1)%16], [x,y]=point(i,t.score*29), [nx,ny]=point(i+1,(next.score??0)*29);
        return <g key={t.id}>{next.score!==null&&<line x1={x} y1={y} x2={nx} y2={ny} stroke={t.color} strokeWidth="2.5"/>}
          <circle cx={x} cy={y} r={4} fill={t.color}><title>{`${t.name}：${score(t.score)} / 4`}</title></circle></g>;
      })}
    </svg>
    <figcaption><ul className="v3-dash-legend">{powers.map(p=><li key={p.id} style={accent(p.color)}><i/>{p.name}</li>)}</ul></figcaption>
  </figure>;
}
const benefits=[
  [Radar,"診断結果と16テーマの詳しい読み解き"],
  [BookOpen,"経営実学や他の経営者の事例に照らした現在地の整理"],
  [ListOrdered,"自社の経営課題の優先順位"],
  [Compass,"経営スタイルに合った今後の提言"]
] as const;
type Props={report:DashboardDisplay;replay?:ReactNode;diagnosisId?:string}|{scores:DashboardMetrics;pending:ReactNode};
export default function V3DashboardView(props:Props){
  const complete="report" in props?props:null;
  const report=complete?.report;
  const r="scores" in props?props.scores:props.report;
  const replay=complete?.replay,diagnosisId=complete?.diagnosisId;
  const main=r.styles.scores.find(s=>s.id===r.styles.main),sub=r.styles.scores.find(s=>s.id===r.styles.sub);
  const StyleIcon=main?styleIcons[main.id]:Compass;
  return <main className="v3-main v3-dashboard">
    {replay&&<aside className="v3-warning">{replay}</aside>}
    <div className="v3-report-masthead"><span>社長カルテ Light V3</span><strong>{report?"経営診断結果":"採点結果・個別分析は未完了"}</strong>{diagnosisId&&<V3Print/>}</div>
    {"pending" in props&&<div className="v3-gap v3-no-print">{props.pending}</div>}
    <section className="v3-dash-section v3-dash-type">
      <Heading n="01">あなたの経営者タイプ</Heading>
      <div className="v3-dash-style">
        <div className="v3-dash-profile">
          <div className="v3-dash-profile-title"><span className="v3-icon"><StyleIcon size={38} aria-hidden/></span><div>
            <h1>{main?main.name+"タイプ":"未判定"}</h1>{main&&<p className="v3-dash-copy">{main.copy}</p>}
          </div></div>
          {sub&&<p className="v3-dash-sub">サブタイプ <strong>{sub.name}</strong></p>}
          {r.styles.tied.length>1&&<p className="v3-dash-note">同点の傾向：{r.styles.scores.filter(s=>r.styles.tied.includes(s.id)).map(s=>s.name).join("・")}</p>}
          {r.styles.valid===1&&<p className="v3-dash-note">有効回答1問のため参考判定です。</p>}
          {report&&<p className="v3-dash-persona">{report.profile}</p>}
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
          {report&&<p>{report.powerComments[p.id]}</p>}
        </article>;
      })}</div>
      <h3 className="v3-dash-radar-heading">16テーマのレーダーチャート</h3>
      <DetailedRadar powers={r.powers}/>
      <details className="v3-dash-details"><summary>16テーマの点数一覧<ChevronDown size={18} aria-hidden/></summary>
        <div>{r.powers.map(p=><div key={p.id} style={accent(p.color)}><strong>{p.name}</strong><dl>
          {p.themes.map(t=><div key={t.id}><dt>{t.name}</dt><dd>{t.score===null?"未評価":`${score(t.score)} / 4`}</dd></div>)}</dl></div>)}</div>
      </details>
      {report&&<p className="v3-dash-note">16テーマの詳しい読み解きや、今の経営フェーズにおける優先課題は、フィードバック面談で解説します。</p>}
    </section>
    {report&&<><section className="v3-dash-section">
      <Heading n="03">今後の成長に向けて</Heading>
      <div className="v3-dash-growth">{[
        {name:"さらに伸ばしたい強み",icon:TrendingUp,items:report.strengths},
        {name:"気をつけたいポイント",icon:Target,items:report.cautions}
      ].map(group=><div key={group.name}><h3 className="v3-dash-group"><group.icon size={19} aria-hidden/>{group.name}</h3>
        {group.items.map((item,i)=><article key={i} className="v3-dash-insight"><Evidence items={item.evidence}/><h4>{item.title}</h4><p>{item.text}</p></article>)}
      </div>)}</div>
    </section>
    <section className="v3-dash-section v3-dash-spot">
      <Heading n="04">経営の盲点</Heading>
      {report.blindSpot?<><h3 className="v3-dash-group"><Lightbulb size={21} aria-hidden/>{report.blindSpot.title}</h3>
        <Evidence items={report.blindSpot.evidence}/><p>{report.blindSpot.text}</p></>:<p>ご回答の範囲では、優先して指摘できる盲点は見つかりませんでした。</p>}
    </section>
    <section className="v3-dash-section v3-dash-meeting">
      <Heading n="05">フィードバック面談で深掘りできること</Heading>
      <div className="v3-dash-meeting-grid">
        <div><h3>今回の結果から相談できること</h3><ol className="v3-dash-topics">{report.topics.map((topic,i)=><li key={i}><span>{String(i+1).padStart(2,"0")}</span>{topic}</li>)}</ol></div>
        <div><h3>面談で得られること</h3><ul className="v3-dash-benefits">{benefits.map(([Icon,text])=><li key={text}><Icon size={18} aria-hidden/>{text}</li>)}</ul></div>
      </div>
      <div className="v3-dash-cta"><p>診断結果をもとに、今後の経営について一緒に考える面談です。無理な営業や契約の勧誘は行いません。</p>
        {!replay&&(diagnosisId?<V3Booking diagnosisId={diagnosisId}/>:<InterviewForm/>)}</div>
    </section></>}
  </main>;
}
