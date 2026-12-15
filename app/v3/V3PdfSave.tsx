"use client";
import {useRef,useState} from "react";
import {Download} from "lucide-react";

export default function V3PdfSave({diagnosisId}:{diagnosisId:string}){
  const panel=useRef<HTMLDetailsElement>(null),running=useRef(false);
  const [registered,setRegistered]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
  return <details className="v3-pdf-save" ref={panel} data-html2canvas-ignore>
    <summary className="v3-btn v3-secondary"><Download size={18} aria-hidden/>結果をPDFで保存する</summary>
    <form className="v3-gap" onSubmit={async e=>{
      e.preventDefault();
      if(running.current)return;
      const fields=new FormData(e.currentTarget);
      running.current=true;setBusy(true);setError("");
      let saved=registered;
      try{
        if(!saved){
          const response=await fetch("/api/v3/pdf-lead",{method:"POST",headers:{"Content-Type":"application/json"},
            body:JSON.stringify({id:diagnosisId,email:fields.get("email"),companyName:fields.get("company")})});
          if(!response.ok){
            const data=await response.json().catch(()=>null);
            setError(data?.error??"登録できませんでした。");return;
          }
          setRegistered(true);saved=true;
        }
        const report=panel.current?.closest<HTMLElement>("main");
        if(!report)throw new Error("Missing report");
        const {downloadReportPdf}=await import("./report-pdf");
        await downloadReportPdf(report);
      }catch{setError(saved?"PDFを作成できませんでした。もう一度お試しください。":"登録できませんでした。");}
      finally{running.current=false;setBusy(false);}
    }}>
      {!registered&&<>
        <label className="block v3-small-gap">メールアドレス<input className="v3-field" name="email" type="email" autoComplete="email" maxLength={254} required/></label>
        <label className="block v3-small-gap">会社名<input className="v3-field" name="company" autoComplete="organization" maxLength={100} required/></label>
      </>}
      <button className="v3-btn v3-small-gap" type="submit" disabled={busy}>{busy?"準備中…":registered?"PDFをダウンロード":"登録してPDFをダウンロード"}</button>
      {error&&<p className="v3-error" role="alert">{error}</p>}
    </form>
    <a className="v3-muted underline" href="/v3/privacy" target="_blank" rel="noopener">プライバシーポリシー</a>
  </details>;
}
