"use client";
import { useEffect,useRef,useState } from "react";
import { ChevronLeft,ChevronRight,Search,X } from "lucide-react";
import { adminPageSize,diagnosisSearch,type AdminDetail,type AdminFilter,type AdminList,type AdminRow } from "@/lib/v3/admin-data";
import FeedbackReport from "./FeedbackReport";
import KnowledgeLibrary from "./KnowledgeLibrary";
import "../../v3/v3.css";
import "../../v3/v3-polish.css";
import "./feedback-report.css";
import "./admin.css";

const blank={from:"",to:"",filter:"all" as AdminFilter,q:""};
const filters:readonly [AdminFilter,string][]=[["all","すべて"],["diagnosis","診断のみ"],["pdf","PDF取得登録済"],["meeting","面談申込済"]];
const labels={generating:"処理中",complete:"完了",failed:"失敗"};
const date=(value:string|null)=>value?new Date(value).toLocaleString("ja-JP",{timeZone:"Asia/Tokyo"}):"―";
const rate=(n:number,d:number)=>d?`${new Intl.NumberFormat("ja-JP",{maximumFractionDigits:1}).format(n/d*100)}%`:"―";

function Status({row}:{row:AdminRow}){return <span className="v3-admin-status" data-status={row.status}>{labels[row.status]}</span>;}

class AdminRequestError extends Error{constructor(message:string,readonly status:number){super(message);}}
async function readAdmin(params:URLSearchParams,token="",signal?:AbortSignal){
  const res=await fetch(`/api/v3/admin?${params}`,{headers:token?{Authorization:`Bearer ${token}`}:{},cache:"no-store",signal});
  const result=await res.json();
  if(!res.ok)throw new AdminRequestError(result.error,res.status);
  return result;
}
const linkedDiagnosis=()=>new URLSearchParams(window.location.search).get("deliveryDiagnosis");

export default function V3Admin(){
  const [token,setToken]=useState(""),[list,setList]=useState<AdminList|null>(null),[current,setCurrent]=useState<AdminDetail|null>(null);
  const [form,setForm]=useState(blank),[applied,setApplied]=useState(blank);
  const [tab,setTab]=useState<"people"|"knowledge">("people");
  const [error,setError]=useState(""),[busy,setBusy]=useState(false);
  const [checking,setChecking]=useState(true);
  const [legacy,setLegacy]=useState(false);
  const detailHeading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{if(current)detailHeading.current?.focus();},[current]);
  useEffect(()=>{
    const controller=new AbortController();
    (async()=>{
      try{
        const first=await readAdmin(new URLSearchParams(),"",controller.signal);
        if(controller.signal.aborted)return;
        setList(first);
        const id=linkedDiagnosis();
        if(id)setCurrent((await readAdmin(new URLSearchParams({id}),"",controller.signal)).data);
      }catch(e){if(!controller.signal.aborted&&!(e instanceof AdminRequestError&&e.status===401))setError("管理画面を読み込めませんでした。");}
      finally{if(!controller.signal.aborted)setChecking(false);}
    })();
    return ()=>controller.abort();
  },[]);
  function handleError(e:unknown){
    if(e instanceof AdminRequestError&&e.status===401){setList(null);setCurrent(null);setToken("");}
    setError(e instanceof Error?e.message:"診断データを取得できませんでした。");
  }
  async function load(filters=applied,page=0,id?:string){
    if(busy)return;
    setBusy(true);setError("");
    try{
      const next=await readAdmin(new URLSearchParams({...filters,page:String(page)}),token) as AdminList;
      setList(next);setApplied(filters);setCurrent(null);
      if(id)setCurrent((await readAdmin(new URLSearchParams({id}),token)).data);
    }catch(e){handleError(e);}
    finally{setBusy(false);}
  }
  async function show(id:string){
    if(busy)return;
    setBusy(true);setError("");setCurrent(null);
    try{setCurrent((await readAdmin(new URLSearchParams({id}),token)).data);}
    catch(e){handleError(e);}
    finally{setBusy(false);}
  }
  async function login(form:HTMLFormElement){
    if(busy)return;
    const fields=new FormData(form);
    setBusy(true);setError("");
    try{
      const res=await fetch("/api/v3/admin/session",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({email:fields.get("email"),password:fields.get("password")})});
      form.reset();
      if(!res.ok)throw new Error((await res.json()).error);
      setToken("");setList(await readAdmin(new URLSearchParams()));setForm(blank);setApplied(blank);setTab("people");
      const id=linkedDiagnosis();
      setCurrent(id?(await readAdmin(new URLSearchParams({id}))).data:null);
    }catch(e){handleError(e);}
    finally{setBusy(false);}
  }
  async function logout(){
    setBusy(true);setError("");
    try{
      const res=await fetch("/api/v3/admin/session",{method:"DELETE"});
      if(!res.ok)throw new Error("ログアウトできませんでした。もう一度お試しください。");
      setToken("");setList(null);setCurrent(null);setForm(blank);setApplied(blank);setTab("people");setLegacy(false);
    }catch{setError("ログアウトできませんでした。もう一度お試しください。");}
    finally{setBusy(false);}
  }
  const s=list?.summary;
  const metrics=s?[["診断実行数",s.executed],["診断正常完了数",s.completed],["診断完了率",rate(s.completed,s.executed)],
    ["PDF取得登録数",s.pdfRegistered],["PDF取得登録率",rate(s.pdfRegistered,s.completed)],
    ["面談申込数",s.meetingRegistered],["面談申込率",rate(s.meetingRegistered,s.completed)]]:[];

  return <div className="v3-app v3-admin"><section className="v3-main v3-admin-controls v3-admin-shell">
    <div className="v3-admin-top"><h1>社長カルテ V3 管理</h1>{list&&<button type="button" className="v3-btn v3-secondary" disabled={busy} onClick={()=>void logout()}>ログアウト</button>}</div>
    {checking?<p className="v3-gap" role="status">ログイン状態を確認中…</p>:!list?<>
      {legacy?<form className="v3-admin-login" onSubmit={e=>{e.preventDefault();void load(blank,0,linkedDiagnosis()??undefined);}}>
        <label>管理用トークン<input type="password" className="v3-field" required value={token} autoComplete="off" onChange={e=>setToken(e.target.value)}/></label>
        <button disabled={busy} className="v3-btn">管理用トークンで開く</button>
      </form>:<form className="v3-admin-login" onSubmit={e=>{e.preventDefault();void login(e.currentTarget);}}>
        <label>メールアドレス<input name="email" type="email" className="v3-field" required autoComplete="username" maxLength={254}/></label>
        <label>パスワード<input name="password" type="password" className="v3-field" required autoComplete="current-password" maxLength={256}/></label>
        <button disabled={busy} className="v3-btn">ログイン</button>
      </form>}
      <button type="button" className="v3-btn v3-secondary v3-gap" disabled={busy} onClick={()=>{setLegacy(!legacy);setToken("");setError("");}}>{legacy?"メールでログイン":"従来のトークンで開く"}</button>
    </>:<>
      <nav aria-label="管理機能" className="v3-admin-tabs">
        <button type="button" aria-pressed={tab==="people"} onClick={()=>setTab("people")}>受検者管理</button>
        <button type="button" aria-pressed={tab==="knowledge"} onClick={()=>setTab("knowledge")}>経営実学</button>
      </nav>
      {tab==="knowledge"?<KnowledgeLibrary token={token} onUnauthorized={()=>handleError(new AdminRequestError("ログインし直してください。",401))}/>:<>
        <dl className="v3-admin-kpis">{metrics.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{typeof value==="number"?value.toLocaleString("ja-JP"):value}</dd></div>)}</dl>
        <p className="v3-muted v3-admin-caption">日本時間の診断受付日で集計。実行数は保存済みの受付記録に基づき、受付前の拒否や記録されていない過去の実行・失敗は含みません。PDF・面談の登録率は正常完了数が分母です。</p>
        <form className="v3-admin-filters" onSubmit={e=>{e.preventDefault();const q=form.q.trim(),id=diagnosisSearch(q);const next=id?{...blank,q:id}:form;setForm(next);void load(next);}}>
          <label>集計開始日<input className="v3-field" type="date" value={form.from} max={form.to||undefined} onChange={e=>setForm({...form,from:e.target.value})}/></label>
          <label>集計終了日<input className="v3-field" type="date" value={form.to} min={form.from||undefined} onChange={e=>setForm({...form,to:e.target.value})}/></label>
          <label>絞り込み<select className="v3-field" value={form.filter} onChange={e=>setForm({...form,filter:e.target.value as AdminFilter})}>{filters.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
          <label>検索<input type="search" className="v3-field" value={form.q} maxLength={300} placeholder="診断ID・結果URL・会社名・氏名・メール" onChange={e=>setForm({...form,q:e.target.value})}/></label>
          <button className="v3-btn" disabled={busy}><Search size={16} aria-hidden/>適用</button>
          <button type="button" className="v3-btn v3-secondary" disabled={busy} onClick={()=>{setForm(blank);void load(blank);}} title="条件をクリア" aria-label="条件をクリア"><X size={17}/></button>
        </form>
        <div className="v3-admin-top"><h2>受検者一覧 <small>{list.total.toLocaleString("ja-JP")}件</small></h2><div className="v3-row">
          <button type="button" className="v3-btn v3-secondary" aria-label="前のページ" title="前のページ" disabled={busy||list.page===0} onClick={()=>void load(applied,list.page-1)}><ChevronLeft size={17}/></button>
          <button type="button" className="v3-btn v3-secondary" aria-label="次のページ" title="次のページ" disabled={busy||(list.page+1)*adminPageSize>=list.total} onClick={()=>void load(applied,list.page+1)}><ChevronRight size={17}/></button>
        </div></div>
        <p className="v3-muted v3-admin-caption">{applied.from||"開始日指定なし"} 〜 {applied.to||"終了日指定なし"}・日本時間。メールの受信やeEasyの予約完了は確認できません。</p>
        {list.data.length?<div className="v3-table-wrap v3-admin-table" tabIndex={0} aria-label="受検者一覧"><table className="v3-table"><thead><tr>{["診断日時","診断ID","ステータス","会社名","氏名","メールアドレス","年商","社員数","創業年数","PDF取得登録","面談申込","詳細"].map(h=><th key={h} scope="col">{h}</th>)}</tr></thead><tbody>
          {list.data.map(row=><tr key={row.id}><td>{date(row.created_at)}</td><td><code>{row.id}</code></td><td><Status row={row}/></td><td>{row.contact.companyName||"未登録"}</td><td>{row.contact.name||"未登録"}</td><td>{row.contact.email||"未登録"}</td>
            <td>{row.attributes_json?.revenue||"―"}</td><td>{row.attributes_json?.employees||"―"}</td><td>{row.attributes_json?.years||"―"}</td><td>{row.pdf?"登録済":"―"}</td><td>{row.contact_at?"登録済":"―"}</td>
            <td><button type="button" className="v3-btn v3-secondary" disabled={busy} onClick={()=>void show(row.id)}>詳細</button></td></tr>)}
        </tbody></table></div>:<p className="v3-gap">該当する診断はありません。</p>}
        {current&&<section className="v3-admin-detail" aria-label="診断詳細"><div className="v3-admin-top"><h2 ref={detailHeading} tabIndex={-1}>診断詳細</h2><button className="v3-btn v3-secondary" onClick={()=>setCurrent(null)}>詳細を閉じる</button></div>
          <dl className="v3-feedback-facts">{[["診断ID",current.id],["診断日時",date(current.created_at)],["ステータス",labels[current.status]],["正常完了日時",date(current.completed_at)],
            ["会社名",current.contact.companyName],["氏名",current.contact.name],["メールアドレス",current.contact.email],
            ["年商",current.attributes_json?.revenue],["社員数",current.attributes_json?.employees],["創業年数",current.attributes_json?.years],
            ["PDF取得登録日時",date(current.pdf?.created_at??null)],["PDF登録時の氏名",current.pdf?.recipient_name],["PDF登録時のメール",current.pdf?.email],
            ["PDF送信受付",current.pdf?.delivery_sent_at?date(current.pdf.delivery_sent_at):current.pdf?"記録なし（送信未確認）":"―"],
            ["面談申込登録日時",date(current.contact_at)],["面談申込時の氏名",current.meetingContact?.name],["面談申込時のメール",current.meetingContact?.email],["eEasy予約",current.contact_at?"未確認":"―"]
          ].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value||"―"}</dd></div>)}</dl>
          <details className="v3-gap"><summary>設問への回答（{current.answers.length}件）</summary><p className="v3-muted">設問バージョン：{current.question_version}。旧バージョンの回答は保存されたコードを表示します。</p><dl className="v3-admin-answers">{current.answers.map(a=><div key={a.id}><dt>{a.id} {a.question}</dt><dd>{a.answer}</dd></div>)}</dl></details>
          {!current.result_json&&<p className="v3-gap">閲覧できる保存済みの診断結果はありません。</p>}
        </section>}
      </>}
    </>}
    {busy&&<p role="status" className="v3-gap">読み込み中…</p>}
    {error&&<p role="alert" className="v3-error v3-gap">{error}</p>}
  </section>{tab==="people"&&current?.result_json&&<FeedbackReport report={current.result_json} companyName={current.contact.companyName??""}
    name={current.contact.name??""} attributes={current.attributes_json??undefined}/>}</div>;
}

