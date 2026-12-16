"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChartNoAxesCombined, RotateCw } from "lucide-react";
import type { PublicReport } from "@/lib/v3/ai-provider";
import { USAGE_TERMS_VERSION } from "@/lib/v3/answer-data";
import { useV3Draft } from "../useV3Draft";
import V3ResultView from "../V3ResultView";
import V3DashboardView from "../V3DashboardView";
import {captureAttribution} from "../usage-client";

const errorMessages:Record<string,string>={
  not_configured:"AIの接続設定が完了していないため、結果はまだ生成できません。",
  timeout:"AIの応答が時間内に届きませんでした。",
  communication:"AIサービスとの通信に失敗しました。",
  provider_rejected:"AIサービスがリクエストを受け付けませんでした。接続設定をご確認ください。",
  invalid_output:"生成された結果の形式や根拠を確認できませんでした。",
  audit_failed:"検証用の保存先を確認できないため、正式な結果は表示していません。",
  budget_stopped:"検証の利用上限または利用量を確認できないため、処理を停止しました。",
  generation_failed:"結果の生成を完了できませんでした。",
  incomplete:"結果の表示に必要な回答が揃っていません。",
  version:"診断のバージョンが変わりました。回答画面をご確認ください。",
  rate_limited:"本日の診断受付上限に達しました。時間をおいてお試しください。",
  previous_failure:"この診断の生成を完了できませんでした。同じ回答での自動再生成は行いません。",
  terms_required:"診断を生成するには、基本情報画面で利用条件に同意してください。",
  owner_missing:"このブラウザの診断セッションを確認できません。回答画面から進み直してください。"
};
export default function V3Result(){
  const {draft,ready}=useV3Draft();
  const [report,setReport]=useState<PublicReport|null>(null);
  const [diagnosisId,setDiagnosisId]=useState<string>();
  const [checked,setChecked]=useState(false);
  const [resuming,setResuming]=useState(false);
  const [lookupAttempt,setLookupAttempt]=useState(0);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const lock=useRef(false);
  useEffect(()=>{
    if(!ready)return;
    const controller=new AbortController();
    let timer:ReturnType<typeof setTimeout>|undefined;
    const deadline=Date.now()+185_000;
    async function lookup(){
      try{
        const r=await fetch("/api/v3/evaluate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"lookup",...draft}),signal:controller.signal});
        const data=await r.json();
        if(controller.signal.aborted)return;
        if(r.ok){if(data.resultUrl)window.location.replace(data.resultUrl);else setReport(data.report);return;}
        if(data.code==="in_progress"&&Date.now()<deadline){
          setResuming(true);setError("");timer=setTimeout(lookup,4000);return;
        }
        setResuming(false);setError(data.code==="not_cached"?"":data.code==="in_progress"?"timeout":data.code);
      }catch{if(!controller.signal.aborted){setResuming(false);setError("communication");}}
      finally{if(!controller.signal.aborted)setChecked(true);}
    }
    void lookup();
    return ()=>{controller.abort();clearTimeout(timer);};
  },[ready,draft,lookupAttempt]);
  async function generate(){
    if(lock.current)return;
    lock.current=true;setBusy(true);setError("");
    try{
      const r=await fetch("/api/v3/evaluate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"generate",...draft,attribution:captureAttribution()})});
      const data=await r.json();
      if(r.ok&&data.resultUrl){
        const id=/^\/v3\/result\/([a-f0-9-]{36})$/.exec(data.resultUrl)?.[1];
        if(id&&data.report?.dashboard){
          window.history.replaceState(null,"",data.resultUrl);
          setDiagnosisId(id);setReport(data.report);
        }else window.location.replace(data.resultUrl);
      }
      else if(r.ok&&data.providerCalled===true&&data.report)setReport(data.report);
      else if(data.code==="in_progress"){setResuming(true);setLookupAttempt(n=>n+1);}
      else setError(data.code||"generation_failed");
    }catch{setError("communication");}
    finally{lock.current=false;setBusy(false);}
  }
  if(!ready)return <main className="v3-main"><p role="status">回答を読み込んでいます…</p></main>;
  const waiting=busy||resuming;
  const issue=error||(checked&&draft.termsVersion!==USAGE_TERMS_VERSION?"terms_required":"");
  if(report?.dashboard)return <V3DashboardView report={report.dashboard} diagnosisId={diagnosisId}/>;
  if(report)return <V3ResultView report={report}/>;
  if(waiting)return <main className="v3-main v3-narrow v3-result-wait">
    <div className="v3-wait-mark" aria-hidden="true"><ChartNoAxesCombined size={38}/></div>
    <h1>診断作成中…</h1>
    <p role="status">ご回答をもとに、個別の診断結果を作成しています。</p>
    <div className="v3-wait-track" aria-hidden="true"><span/></div>
  </main>;
  return <main className="v3-main v3-narrow v3-result-gate"><h1>診断結果</h1>
    {issue&&<p className="v3-gap v3-warning" role="alert">{errorMessages[issue]||errorMessages.generation_failed} 回答はこのブラウザに残っています。</p>}
    {!checked?<p className="v3-muted" role="status">保存済みの診断を確認しています…</p>:
    !["incomplete","version","previous_failure","owner_missing","terms_required"].includes(issue)&&<>
      <p className="v3-muted v3-gap">結果の作成に、診断への回答および任意の会社属性を送信します。<br/>（氏名・連絡先などの個人情報は送信しません）</p>
      <p className="v3-muted v3-gap">詳細は<Link href="/v3/privacy" className="underline">診断データの取り扱い</Link>をご確認のうえ、結果を生成してください。</p>
      <button className="v3-btn v3-gap" type="button" onClick={generate}>{issue?<RotateCw size={16} aria-hidden/>:null}{issue?"もう一度試す":"診断結果を確認する"}</button>
      <p className="v3-muted v3-small-gap">※結果の表示には1分前後かかる場合がございます。</p>
    </>}
    <Link className="v3-btn v3-secondary v3-gap" href="/v3/assessment?resume=1">回答に戻る</Link>
  </main>;
}
