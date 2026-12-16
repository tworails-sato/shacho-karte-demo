"use client";
import Link from "next/link";
import { useState } from "react";
import type { PublicReport } from "@/lib/v3/ai-provider";
import type { Attributes } from "@/lib/v3/questions";
import FeedbackReport from "./FeedbackReport";
import KnowledgeLibrary from "./KnowledgeLibrary";
import "../../v3/v3.css";
import "../../v3/v3-polish.css";
import "./feedback-report.css";

type Lead={id:string;contact_at:string;contact_json:{companyName:string;name:string;email:string};result_json?:PublicReport;attributes_json?:Partial<Attributes>};
export default function V3Admin(){
  const [token,setToken]=useState(""),[leads,setLeads]=useState<Lead[]|null>(null),[current,setCurrent]=useState<Lead|null>(null);
  const [error,setError]=useState(""),[busy,setBusy]=useState(false),[page,setPage]=useState(0);
  async function load(secret:string,number:number,id?:string,delivery?:string){
    setBusy(true);setError("");
    try{
      const response=await fetch(delivery?`/api/v3/admin?deliveryDiagnosis=${encodeURIComponent(delivery)}`:id?`/api/v3/admin?id=${encodeURIComponent(id)}`:`/api/v3/admin?page=${number}`,{
        headers:{Authorization:`Bearer ${secret}`},cache:"no-store"});
      const result=await response.json();
      if(!response.ok){setError(result.error);return;}
      if(id||delivery)setCurrent(result.data);else{setPage(number);setLeads(result.data);setCurrent(null);}
    }catch{setError("診断データを取得できませんでした。");}
    finally{setBusy(false);}
  }
  return <div className="v3-app v3-admin"><section className="v3-main v3-admin-controls">
    <Link className="v3-btn v3-secondary" href="/admin">管理画面に戻る</Link><h1 className="v3-space">社長カルテ 面談希望</h1>
    {!leads?<form className="v3-gap" onSubmit={e=>{e.preventDefault();const delivery=new URLSearchParams(window.location.search).get("deliveryDiagnosis");void load(token,0,undefined,delivery??undefined);}}>
      <label>管理用トークン<input type="password" className="v3-field" required value={token} autoComplete="off" onChange={e=>setToken(e.target.value)}/></label>
      <button disabled={busy} className="v3-btn v3-gap">管理用トークンで開く</button>
    </form>:<>
      <KnowledgeLibrary token={token}/>
      <div className="v3-row v3-gap">
        <button className="v3-btn v3-secondary" disabled={busy||page===0} onClick={()=>void load(token,page-1)}>前の50件</button>
        <button className="v3-btn v3-secondary" disabled={busy||leads.length<50} onClick={()=>void load(token,page+1)}>次の50件</button>
        <button className="v3-btn v3-secondary" onClick={()=>{setToken("");setLeads(null);setCurrent(null);setError("");}}>閉じる</button>
      </div>
      {!leads.length&&<p className="v3-gap">面談希望の登録はありません。</p>}
      {!!leads.length&&<div className="v3-table-wrap"><table className="v3-table"><thead><tr><th>登録日時</th><th>会社名・氏名</th><th>予約照合用メール</th><th>診断</th></tr></thead><tbody>
        {leads.map(lead=><tr key={lead.id}><td>{new Date(lead.contact_at).toLocaleString("ja-JP",{timeZone:"Asia/Tokyo"})}</td><td>{lead.contact_json.companyName} / {lead.contact_json.name}</td><td>{lead.contact_json.email}</td>
          <td><button className="v3-btn v3-secondary" disabled={busy} onClick={()=>void load(token,page,lead.id)}>診断結果</button></td></tr>)}
      </tbody></table></div>}
    </>}
    {error&&<p role="alert" className="v3-error v3-gap">{error}</p>}
  </section>{current?.result_json&&<FeedbackReport report={current.result_json} companyName={current.contact_json.companyName}
    name={current.contact_json.name} attributes={current.attributes_json}/>}</div>;
}
