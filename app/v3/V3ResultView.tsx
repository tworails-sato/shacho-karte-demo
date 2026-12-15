import { Compass, Handshake, Gem, Wrench, Users, ChartNoAxesCombined, Telescope, CircleHelp } from "lucide-react";
import type { PublicReport } from "@/lib/v3/ai-provider";
import type { ReactNode } from "react";
import V3Radar from "./V3Radar";
import InterviewForm from "./InterviewForm";
import V3DashboardView from "./V3DashboardView";
import ResultWatermark from "./ResultWatermark";

const icons={strategy:Compass,sales:Handshake,value:Gem,execution:Wrench,people:Users,numbers:ChartNoAxesCombined,venture:Telescope};

export default function V3ResultView({report,replay,diagnosisId,feedbackHeader}:{report:PublicReport;replay?:ReactNode;diagnosisId?:string;feedbackHeader?:ReactNode}){
  if(report.dashboard)return <V3DashboardView report={report.dashboard} replay={replay} diagnosisId={diagnosisId} feedbackHeader={feedbackHeader}/>;
  const Icon=report.style?icons[report.style.id]:CircleHelp;
  const s=report.sections;
  return <main className="v3-main v3-result">
    {feedbackHeader}
    {replay&&<div className="v3-warning" role="note"><strong>審査不合格または未確定・開発専用プレビュー</strong><p>保存済みAI生成文です。この画面は正式な診断結果ではありません。</p>{replay}</div>}
    <header><p className="v3-eyebrow">あなたの経営者タイプ</p><div className="v3-row v3-small-gap"><div className="v3-icon"><Icon size={40} aria-hidden/></div><h1>{report.style?.name??(report.styleStatus==="traits"?"経営への向き合い方":"経営者タイプは判定保留")}</h1></div>
      {report.style&&<p className="v3-small-gap">{report.styleStatus==="orientation"?"思考特性と今後の成長志向に共通するタイプです。":report.style.description}</p>}
      {!!report.styleTraits?.length&&<dl className="v3-small-gap">{report.styleTraits.map(trait=><div key={trait.role}><dt className="inline font-semibold">{trait.role}：</dt><dd className="inline">{trait.name}</dd></div>)}</dl>}
      <p className="v3-muted v3-gap">自己回答に基づく診断です。指標は経営の実践段階を示し、能力や原因を確定するものではありません。未評価項目は最低点として扱いません。</p>
    </header>
    <section className="v3-band"><h2>01　サマリー</h2><p className="v3-gap">{s.summary}</p></section>
    <section className="v3-band"><h2>02　経営基盤のバランス</h2><p className="v3-muted v3-small-gap">会社の実践状況を1〜4の段階で表した指標です。経営者タイプの適合率ではありません。</p>
      <ul className="v3-meters">{report.domains.map(d=><li key={d.name}><div><b>{d.name}</b><p className="v3-muted">{d.description}</p></div>
        {d.score===null?<span className="v3-muted">未評価</span>:<><meter aria-label={d.name} min={0} max={4} value={d.score} style={{color:d.color}}/><span>{d.score.toFixed(1)} / 4</span></>}
      </li>)}</ul><p className="v3-gap">{s.balance}</p>
    </section>
    <section className="v3-band"><h2>03　今後の成長に向けて</h2><dl className="v3-facts"><div><dt><strong>さらに伸ばすべき強み</strong></dt><dd>{s.strength}</dd></div><div><dt><strong>注意すべきポイント</strong></dt><dd>{s.caution}</dd></div></dl></section>
    <section className="v3-band"><h2>04　経営アセスメント</h2><V3Radar themes={report.themes}/><p className="v3-gap">{s.assessment}</p></section>
    <section className="v3-band v3-featured"><h2>05　{report.blindSpot?.appliedKnowledge?"経営の実学から見えた盲点":"経営の盲点"}</h2>
      {report.blindSpot?<><h3 className="v3-gap">{report.blindSpot.title}</h3><p className="v3-small-gap">{report.blindSpot.text}</p></>:<p className="v3-gap">ご回答の範囲では、優先して指摘できる盲点は見つかりませんでした。</p>}
    </section>
    <section className="v3-band"><h2>06　フィードバック面談</h2>{report.topics.length>0&&<ol className="v3-facts">{report.topics.map((t,i)=><li key={t}>{i+1}. {t}</li>)}</ol>}
      {!replay&&!feedbackHeader&&<>{!report.topics.length&&<p className="v3-gap">フィードバック面談では、今回の結果をもとに、目標に向けて何から取り組むかを一緒に整理します。</p>}<InterviewForm/></>}
    </section>
    <ResultWatermark/>
  </main>;
}
