"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { RotateCw } from "lucide-react";
import type { PublicReport } from "@/lib/v3/ai-provider";
import { useV3Draft } from "../useV3Draft";
import V3ResultView from "../V3ResultView";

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
  in_progress:"診断結果を作成中です。しばらくしてからこの画面を更新してください。",
  previous_failure:"この診断の生成を完了できませんでした。同じ回答での自動再生成は行いません。",
  owner_missing:"このブラウザの診断セッションを確認できません。回答画面から進み直してください。"
};
export default function V3Result(){
  const {draft,ready}=useV3Draft();
  const [report,setReport]=useState<PublicReport|null>(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const lock=useRef(false);
  useEffect(()=>{
    if(!ready)return;
    const controller=new AbortController();
    fetch("/api/v3/evaluate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"lookup",...draft}),signal:controller.signal})
      .then(async r=>{const data=await r.json();if(controller.signal.aborted)return;if(r.ok){if(data.resultUrl)window.location.replace(data.resultUrl);else setReport(data.report);}else if(data.code!=="not_cached")setError(data.code);})
      .catch(()=>{if(!controller.signal.aborted)setError("communication");});
    return ()=>controller.abort();
  },[ready,draft]);
  async function generate(){
    if(lock.current)return;
    lock.current=true;setBusy(true);setError("");
    try{
      const r=await fetch("/api/v3/evaluate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"generate",...draft})});
      const data=await r.json();
      if(r.ok&&data.resultUrl)window.location.replace(data.resultUrl);
      else if(r.ok&&data.providerCalled===true&&data.report)setReport(data.report);
      else setError(data.code||"generation_failed");
    }catch{setError("communication");}
    finally{lock.current=false;setBusy(false);}
  }
  if(!ready)return <main className="v3-main"><p role="status">回答を読み込んでいます…</p></main>;
  if(!report)return <main className="v3-main v3-narrow"><p className="v3-eyebrow">社長カルテ Light V3</p><h1>診断結果</h1>
    {error&&<p className="v3-gap v3-warning" role="alert">{errorMessages[error]||errorMessages.generation_failed} 回答はこのブラウザに残っています。</p>}
    {!["incomplete","version","in_progress","previous_failure","owner_missing"].includes(error)&&<>
      <p className="v3-muted v3-gap">結果の作成に、診断回答と任意の会社属性をOpenAIへ送信します。氏名や連絡先は送信しません。診断結果と回答は再閲覧・面談対応のために保存します。<Link href="/v3/privacy" className="underline">診断データの取り扱い</Link>を確認のうえ、結果を生成してください。</p>
      <button className="v3-btn v3-gap" type="button" onClick={generate} disabled={busy}>{error?<RotateCw size={16} aria-hidden/>:null}{busy?"分析・確認中…":error?"もう一度試す":"AIで診断結果を生成する"}</button>
      {busy&&<p className="v3-muted v3-small-gap" role="status">診断内容を確認しています。画面を閉じずにお待ちください。</p>}
    </>}
    <Link className="v3-btn v3-secondary v3-gap" href="/v3/assessment">回答に戻る</Link>
  </main>;
  return <V3ResultView report={report}/>;
}
