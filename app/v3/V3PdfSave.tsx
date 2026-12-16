"use client";
import {useRef,useState} from "react";
import {Mail,Printer} from "lucide-react";
import {funnelAttempt} from "./usage-client";

export default function V3PdfSave({diagnosisId}:{diagnosisId:string}){
  const running=useRef(false);
  const [sent,setSent]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
  return <section className="v3-pdf-save" aria-labelledby="v3-result-email-title">
    <h3 id="v3-result-email-title">まずは結果を手元に残したい方へ</h3>
    <p>お名前とメールアドレスをご入力いただくと、診断結果をPDFでお届けします。</p>
    {sent?<div className="v3-gap"><p role="status">結果送付の登録が完了しています。</p><button className="v3-btn v3-secondary v3-small-gap" type="button" onClick={()=>window.print()}><Printer size={18} aria-hidden/>診断結果をPDFに保存</button></div>:<form className="v3-gap" onSubmit={async e=>{
      e.preventDefault();
      if(running.current)return;
      const fields=new FormData(e.currentTarget);
      running.current=true;setBusy(true);setError("");
      try{
        const response=await fetch("/api/v3/pdf-lead",{method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({id:diagnosisId,email:fields.get("email"),name:fields.get("name"),attempt:funnelAttempt()})});
        const data=await response.json().catch(()=>null);
        if(!response.ok||!data?.ok){setError(data?.error??"登録できませんでした。");return;}
        setSent(true);
      }catch{setError("通信に失敗しました。同じメールアドレスでもう一度お試しください。");}
      finally{running.current=false;setBusy(false);}
    }}>
      <label className="block v3-small-gap">お名前<input className="v3-field" name="name" autoComplete="name" maxLength={100} required/></label>
      <label className="block v3-small-gap">メールアドレス<input className="v3-field" name="email" type="email" autoComplete="email" maxLength={254} required/></label>
      <button className="v3-btn v3-secondary v3-small-gap" type="submit" disabled={busy}><Mail size={18} aria-hidden/>{busy?"送信中…":"結果をメールで受け取る"}</button>
      {error&&<p className="v3-error" role="alert">{error}</p>}
    </form>}
    <a className="v3-muted underline" href="/v3/privacy" target="_blank" rel="noopener">プライバシーポリシー</a>
  </section>;
}

