"use client";
import { Suspense, useEffect, useState, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight, ArrowLeft, Check, RotateCcw, Save } from "lucide-react";
import { attributeOptions, sections, commonQuestions, type Attributes, type Question } from "@/lib/v3/questions";
import { USAGE_TERMS_VERSION, validAnswer, type Draft } from "@/lib/v3/answer-data";
import { useV3Draft } from "../useV3Draft";
import QuestionInput from "../QuestionInput";
import {trackFunnel} from "../usage-client";
async function prepare(draft:Draft,signal?:AbortSignal):Promise<Question[]>{
  const reply=await fetch("/api/v3/evaluate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"prepare",...draft}),signal});
  if(!reply.ok)throw new Error("prepare");
  return (await reply.json()).questions;
}
export default function V3Assessment(){
  return <Suspense fallback={<AssessmentLoading/>}><AssessmentFlow/></Suspense>;
}
function AssessmentLoading(){
  return <main className="v3-main"><p role="status">途中回答を確認しています…</p></main>;
}
function AssessmentFlow(){
  const {draft,update,ready,hasSaved,reset,storageError,retry}=useV3Draft();const router=useRouter();const [message,setMessage]=useState("");const [error,setError]=useState("");const heading=useRef<HTMLHeadingElement>(null);
  const searchParams=useSearchParams();
  const [entryChosen,setEntryChosen]=useState(false);
  const needsChoice=hasSaved&&!entryChosen&&searchParams.get("resume")!=="1";
  const [extras,setExtras]=useState<Question[]|null>(null);
  const [preparing,setPreparing]=useState(false);
  const [termsReview,setTermsReview]=useState(false);
  const agreed=draft.termsVersion===USAGE_TERMS_VERSION;
  const lock=useRef(false);
  useEffect(()=>{
    if(!ready||needsChoice||!agreed||termsReview||draft.step!==5||extras!==null)return;
    const controller=new AbortController();
    prepare(draft,controller.signal).then(setExtras,()=>{if(!controller.signal.aborted)setError("追加設問を確認できませんでした。戻って再試行してください。");});
    return ()=>controller.abort();
  },[ready,needsChoice,draft,extras,agreed,termsReview]);
  useEffect(()=>{if(ready&&!hasSaved)setEntryChosen(true);},[ready,hasSaved]);
  if(!ready)return <AssessmentLoading/>;
  if(needsChoice)return <main className="v3-main v3-narrow v3-assessment">
    <h1>前回の回答が保存されています</h1>
    <p className="v3-muted v3-small-gap">最初からやり直すと、このブラウザに保存された回答が削除されます。</p>
    <div className="v3-row v3-gap">
      <button type="button" className="v3-btn" onClick={()=>router.replace("/v3/assessment?resume=1",{scroll:false})}>続きから回答 <ArrowRight size={16}/></button>
      <button type="button" className="v3-btn v3-secondary" onClick={()=>{if(window.confirm("保存された回答を削除して最初からやり直しますか？"))reset();}}><RotateCcw size={16}/>最初からやり直す</button>
    </div>
    {storageError&&<p className="v3-warning v3-gap" role="alert">{storageError}</p>}
  </main>;
  const step=agreed&&!termsReview?draft.step:0;
  const current=step===5?extras??[]:step>0?sections[step-1].questions:[];
  const count=[...commonQuestions,...(extras??[])].filter(q=>validAnswer(q,draft.answers[q.id])).length;
  const total=38+(extras?.length??0);
  const tone=count>30?"late":count>total/2?"middle":"early";
  async function next(){
    if(lock.current||(step===5&&extras===null))return;
    if(!agreed){setError("利用条件への同意が必要です。");return;}
    if(current.some(q=>!validAnswer(q,draft.answers[q.id]))){setError("このページの設問に回答してください。不明・対象外も選択できます。");return;}
    let selected=extras;
    if(step===4){
      lock.current=true;setPreparing(true);
      try { selected=await prepare(draft);setExtras(selected); }
      catch { setError("追加設問を確認できませんでした。回答は保持されています。もう一度お試しください。");return; }
      finally { setPreparing(false);lock.current=false; }
    }
    const value={...draft,step:step===0?Math.max(1,draft.step):Math.min(5,step+1)};
    update(value);setTermsReview(false);setError("");setMessage("");
    if(step===0)trackFunnel("started");
    if(step===5 || (step===4&&selected?.length===0)){
      trackFunnel("answered",{version:draft.version,termsVersion:draft.termsVersion,answers:draft.answers,attributes:draft.attributes});
      router.push("/v3/result");return;
    }
    window.scrollTo({top:0,behavior:"instant"});heading.current?.focus();
  }
  return <main className="v3-main v3-narrow v3-assessment"><div className="v3-stepbar"><div className="v3-row v3-between">{step>0&&<span className="v3-status">{step===5?"追加の確認":`設問 ${step} / 4`}</span>}<span className="v3-muted">{count} / {total}問 回答済み</span></div><div className="v3-progress" data-tone={tone} role="progressbar" aria-label="診断の進捗" aria-valuenow={count} aria-valuemin={0} aria-valuemax={total}><span style={{width:`${count/total*100}%`}}/></div>
    <ol className="v3-journey" aria-label="診断の流れ">{["基本情報","設問回答","結果"].map((label,i)=>{
      const stage=step===0?0:1;
      return <li key={label} aria-current={i===stage?"step":undefined} data-done={i<stage}><span>{i<stage?<Check size={13} aria-hidden/>:i+1}</span>{label}</li>;
    })}</ol></div>
    <h1 ref={heading} tabIndex={-1}>{step===0?"基本情報":step===5?"もう少し確認させてください":sections[step-1].title}</h1>
    {step===0?<><p className="v3-gap">※以下をご選択いただくと、より精度の高い診断が可能です（任意）</p><div className="v3-attributes">{Object.entries(attributeOptions).map(([key,options])=><label key={key}>{({employees:"社員数",revenue:"年商",years:"創業年数"} as Record<string,string>)[key]}<select className="v3-field" value={draft.attributes[key as keyof Attributes]} onChange={e=>update({...draft,attributes:{...draft.attributes,[key]:e.target.value}})}><option value="">回答しない</option>{options.map(o=><option key={o}>{o}</option>)}</select></label>)}</div>
      <section className="v3-terms" aria-labelledby="v3-terms-title">
        <p>会社名・氏名・メールアドレスを入力せずに診断できます。任意の会社属性は、社員数・年商・創業年数の範囲から選択します。</p>
        <h2 id="v3-terms-title">利用条件</h2>
        <p>本アセスメントは、ご本人による診断・体験を目的としたものです。</p>
        <p>当社の許諾なく、第三者への配布、営業活動等での利用、設問・診断結果・画面構成の転載、複製、改変、類似サービスへの転用を行うことはできません。</p>
        <p><Link href="/v3/privacy">診断データの取り扱い</Link> ／ <a href="https://www.t-rails.com/privacy" target="_blank" rel="noopener">プライバシーポリシー</a></p>
        <label className="v3-terms-check"><input type="checkbox" required checked={agreed} onChange={e=>{setTermsReview(true);update({...draft,termsVersion:e.target.checked?USAGE_TERMS_VERSION:undefined});setError("");}}/>上記の利用条件に同意して診断を開始します</label>
      </section></>:
    <><p className="v3-muted v3-small-gap">{step===5?"今回の回答と目標に関連する事実を、最大2問だけ確認します。":step===4?"現在の自社に最も近い状態を選んでください。":"実際の状況に近いものをご選択ください。"}</p><div className="v3-gap">{current.map(q=><QuestionInput key={q.id} question={q} value={draft.answers[q.id]} onChange={value=>{update({...draft,answers:{...draft.answers,[q.id]:value}});setError("");}}/>)}</div></>}
    {storageError&&<div className="v3-warning v3-gap" role="alert">{storageError}<button type="button" className="v3-btn v3-secondary v3-small-gap" onClick={retry}>保存を再試行</button></div>}
    {message&&<p role="status" className="v3-status v3-gap">{message}</p>}{error&&<p role="alert" className="v3-error v3-gap">{error}</p>}
    <div className="v3-row v3-between v3-space"><button className="v3-btn v3-secondary" disabled={step===0||preparing} onClick={()=>{setExtras(null);update({...draft,step:step-1});setError("");window.scrollTo({top:0});}}><ArrowLeft size={16}/>戻る</button><button className="v3-btn" onClick={next} disabled={preparing||(step===5&&extras===null)}>{preparing?"確認中…":step===5?"結果を見る":"次へ"}<ArrowRight size={16}/></button></div>
    <button className="v3-btn v3-secondary v3-gap" onClick={()=>{retry();setMessage("保存を試みました。エラーがなければ、同じブラウザから続きを回答できます。");}}><Save size={16}/>回答を途中保存する</button><p className="v3-muted v3-small-gap"><Check size={14} className="inline"/> 回答はこのブラウザだけに保存されます。</p>
  </main>;
}
