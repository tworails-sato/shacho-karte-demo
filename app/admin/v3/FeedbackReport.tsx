"use client";

import { Printer } from "lucide-react";
import type { PublicReport } from "@/lib/v3/ai-provider";
import type { Attributes } from "@/lib/v3/questions";
import V3ResultView from "../../v3/V3ResultView";

type Props={report:PublicReport;companyName:string;name:string;attributes?:Partial<Attributes>};

export default function FeedbackReport({report,companyName,name,attributes}:Props){
  const fields=[["年商",attributes?.revenue],["社員数",attributes?.employees],["創業年数",attributes?.years]] as const;
  return <V3ResultView report={report} feedbackHeader={
    <header className="v3-feedback-header">
      <div className="v3-feedback-top">
        <h1>フィードバック用診断レポート</h1>
        <button className="v3-btn v3-secondary v3-feedback-print" type="button" onClick={()=>window.print()}><Printer size={18} aria-hidden/>PDFに保存</button>
      </div>
      <dl className="v3-feedback-facts">
        {([["会社名",companyName],["お名前",name],...fields] as const).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value?.trim()||"未回答"}</dd></div>)}
      </dl>
    </header>
  }/>;
}
