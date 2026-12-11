"use client";
import { useEffect, useRef, useState } from "react";
import { X, CheckCircle } from "lucide-react";
export default function InterviewForm(){
  const [open,setOpen]=useState(false);const [done,setDone]=useState(false);const close=useRef<HTMLButtonElement>(null);const trigger=useRef<HTMLButtonElement>(null);
  useEffect(()=>{if(!open)return;const before=document.body.style.overflow;document.body.style.overflow="hidden";close.current?.focus();return()=>{document.body.style.overflow=before;trigger.current?.focus();};},[open]);
  return <><button className="v3-btn v3-gap" ref={trigger} onClick={()=>{setOpen(true);setDone(false);}}>無料フィードバック面談を申し込む</button>
  {open&&<div className="v3-dialog" onClick={e=>{if(e.target===e.currentTarget)setOpen(false);}} onKeyDown={e=>{
    if(e.key==="Escape")setOpen(false);
    if(e.key==="Tab"){const nodes=e.currentTarget.querySelectorAll<HTMLElement>('button,input,textarea');const first=nodes[0],last=nodes[nodes.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}
  }}><div role="dialog" aria-modal="true" aria-labelledby="v3-interview-title" className="v3-modal"><div className="v3-row v3-between"><h2 id="v3-interview-title">{done?"テスト申込が完了しました":"フィードバック面談のお申し込み"}</h2><button className="v3-btn v3-secondary" ref={close} aria-label="閉じる" onClick={()=>setOpen(false)}><X size={18}/></button></div>
  {done?<><CheckCircle className="v3-gap text-brand" size={40}/><p className="v3-gap">これはローカル検証です。入力内容は送信・保存していません。メール通知も行っていません。</p><button className="v3-btn v3-gap" onClick={()=>setOpen(false)}>結果へ戻る</button></>:
  <form className="v3-gap" onSubmit={e=>{e.preventDefault();setDone(true);}}><p className="v3-muted">本来は面談の連絡・日程調整のために使用する情報です。今回は検証用のため実際には送信・保存しません。テスト用の値をご入力ください。</p>
  {[{name:"company",label:"会社名",type:"text",autoComplete:"organization"},{name:"name",label:"氏名",type:"text",autoComplete:"name"},{name:"email",label:"メールアドレス",type:"email",autoComplete:"email"}].map(f=><label key={f.name} className="block v3-gap">{f.label} <small>必須</small><input className="v3-field" name={f.name} type={f.type} required maxLength={f.type==="email"?254:100} autoComplete={f.autoComplete}/></label>)}
  <label className="block v3-gap">相談したいこと <small>任意</small><textarea className="v3-field" maxLength={1000} rows={3}/></label><button type="submit" className="v3-btn v3-gap">テスト申込を完了する</button></form>}
  </div></div>}</>;
}
