"use client";
import { useState } from "react";
import { CalendarDays } from "lucide-react";
import {trackFunnel} from "./usage-client";
export function V3Booking({diagnosisId}:{diagnosisId:string}){
  const [busy,setBusy]=useState(false),[error,setError]=useState("");
  return <details className="v3-booking">
    <summary className="v3-btn" onClick={()=>trackFunnel("meeting_clicked",{id:diagnosisId})}><CalendarDays size={18} aria-hidden/>無料で個別フィードバックを受ける</summary>
    <form className="v3-gap" onSubmit={async event=>{
      event.preventDefault();
      if(busy)return;
      const data=new FormData(event.currentTarget);
      setBusy(true);setError("");
      try{
        const res=await fetch("/api/v3/contact",{method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({id:diagnosisId,companyName:data.get("company"),name:data.get("name"),email:data.get("email"),consent:data.get("consent")==="on"})});
        const value=await res.json();
        if(!res.ok||!value.bookingUrl){setError(value.error||"保存に失敗しました。");return;}
        window.location.assign(value.bookingUrl);
      }catch{setError("通信に失敗しました。");}
      finally{setBusy(false);}
    }}>
      <p className="v3-muted">入力した情報を診断結果に紐づけて、日程調整へ進みます。予約時も同じメールアドレスをご使用ください。</p>
      {[["company","会社名","organization"],["name","氏名","name"],["email","メールアドレス","email"]].map(([key,label,auto])=>
        <label className="block v3-small-gap" key={key}>{label}<input className="v3-field" name={key} type={key==="email"?"email":"text"} maxLength={key==="email"?254:100} autoComplete={auto} required/></label>)}
      <label className="v3-row v3-small-gap"><input type="checkbox" name="consent" required/>面談対応のための診断結果と連絡先の紐づけに同意します</label>
      {error&&<p role="alert" className="v3-error">{error}</p>}
      <button type="submit" disabled={busy} className="v3-btn v3-gap">{busy?"保存中…":"日程調整へ進む"}</button>
    </form>
  </details>;
}
