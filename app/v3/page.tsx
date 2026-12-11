"use client";
import Link from "next/link";
import { ArrowRight, RotateCcw } from "lucide-react";
import { useV3Draft } from "./useV3Draft";
export default function V3Start(){const {ready,hasSaved,reset,storageError}=useV3Draft();return <main className="v3-start">
  <div className="v3-start-intro"><div className="v3-main v3-narrow">
    <p className="v3-eyebrow">経営者向け無料診断</p><h1>社長カルテ <span>Light V3</span></h1><p className="v3-start-copy">社長の強さを、組織の強さに変える。</p><p>成長を支えてきた経営スタイルと、日々の判断を振り返る診断です。<br/>38問と、回答に応じた最大2問で、次の成長に向けて確認したいことを整理します。</p>
  </div></div>
  <div className="v3-main v3-narrow v3-start-actions">
  <p className="v3-muted"><strong>所要時間の目安：約5〜10分</strong><br/>会社名・氏名・メールアドレスは入力せず、結果まで確認できます。回答はこのブラウザに途中保存されます。</p>
  {storageError&&<p className="v3-error" role="alert">{storageError}</p>}
  {ready&&hasSaved?<section className="v3-surface v3-gap"><h2>前回の回答が保存されています。</h2><p>続きを回答しますか？</p><div className="v3-row v3-gap"><Link className="v3-btn" href="/v3/assessment">続きから回答 <ArrowRight size={18}/></Link><button className="v3-btn v3-secondary" onClick={()=>{if(window.confirm("V3の途中回答を削除して最初からやり直しますか？"))reset();}}><RotateCcw size={16}/>最初からやり直す</button><Link href="/v3/result" className="v3-muted">結果を確認</Link></div></section>:
  <Link className="v3-btn v3-gap" href="/v3/assessment" aria-disabled={!ready}>診断をはじめる <ArrowRight size={18}/></Link>}
  {process.env.NODE_ENV==="development"&&<Link className="v3-muted v3-gap inline-block underline" href="/v3/debug">開発用の診断検証画面</Link>}
  </div></main>;}
