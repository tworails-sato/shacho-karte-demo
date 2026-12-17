"use client";
import {useState} from "react";
import {caseLabels,knowledgeLabels,kinds,states,type Entry} from "@/lib/v3/library-fields";
type Revision=Entry&{original?:unknown};
export default function KnowledgeLibrary({token,onUnauthorized}:{token:string;onUnauthorized:()=>void}){
  const [rows,list]=useState<Entry[]>([]),[entry,edit]=useState<Entry|null>(null),[history,versions]=useState<Revision[]>([]);
  const [filter,category]=useState(""),[search,query]=useState(""),[error,message]=useState(""),[busy,working]=useState(false),[checked,review]=useState(false),[loaded,ready]=useState(false);
  async function request(id?:string,body?:unknown){
    const res=await fetch("/api/v3/admin/library"+(id?"?id="+encodeURIComponent(id):""),{headers:{...(token?{Authorization:"Bearer "+token}:{}),"Content-Type":"application/json"},method:body?"POST":"GET",body:body?JSON.stringify(body):undefined,cache:"no-store"});
    if(res.status===401)onUnauthorized();
    const data=await res.json();if(!res.ok)throw new Error(data.error);return data;
  }
  async function run(fn:()=>Promise<void>){working(true);message("");try{await fn();}catch(e){message(e instanceof Error?e.message:"処理できませんでした");}finally{working(false);}}
  async function refresh(){const result=await request();list(result.data);ready(true);if(!result.generationEnabled)message("この環境の診断は配備時の原本を使用しています。登録内容の反映には V3_LIBRARY_ENABLED=1 が必要です。");}
  async function detail(id:string){const h:Revision[]=(await request(id)).data;versions(h);edit(h[0]);review(false);}
  function fresh(kind:Entry["kind"]){versions([]);review(false);edit({id:"",revision:0,kind,status:"draft",fields:{title:""}});}
  return <section className="v3-band"><h2>経営実学</h2>
    {!loaded?<button className="v3-btn v3-secondary" disabled={busy} onClick={()=>void run(refresh)}>実学・事例集を開く</button>:<>
      {!rows.length?<button className="v3-btn" disabled={busy} onClick={()=>void run(async()=>{await request(undefined,{action:"seed"});await refresh();})}>現行の29件を取り込む</button>:<>
        <div className="v3-row"><input className="v3-field" aria-label="実学を検索" placeholder="タイトル・ID・本文を検索" value={search} onChange={e=>query(e.target.value)}/>
        <select className="v3-field" aria-label="分類" value={filter} onChange={e=>category(e.target.value)}><option value="">すべての分類</option>{Object.entries(kinds).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></div>
        <div className="v3-row">{(["core","case"] as const).map(k=><button key={k} className="v3-btn v3-secondary" onClick={()=>fresh(k)}>{kinds[k]}を追加</button>)}</div>
        <ul>{rows.filter(r=>(!filter||filter===r.kind)&&[r.id,...Object.values(r.fields)].some(v=>v.includes(search))).map(r=><li key={r.id}><button disabled={busy} onClick={()=>void run(()=>detail(r.id))}>{r.id}　{r.fields.title}　{states[r.status]}・第{r.revision}版</button></li>)}</ul>
      </>}
      {entry&&<form className="v3-band" onSubmit={e=>{e.preventDefault();void run(async()=>{const r=await request(undefined,{...entry,original:undefined,reviewed:checked});await refresh();await detail(r.id);message("保存しました");});}}>
        <h3>{entry.id||"新規登録"}</h3><label>分類<select className="v3-field" disabled={entry.revision>0} value={entry.kind} onChange={e=>fresh(e.target.value as Entry["kind"])}>{Object.entries(kinds).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
        {Object.entries({title:"タイトル",...(entry.kind==="case"?caseLabels:knowledgeLabels),related:"関連実学ID（追加項目は検知対象のTRをカンマ区切りで指定）"}).map(([key,label])=><label className="block my-3" key={key}>{label}<textarea className="v3-field" rows={key==="title"?1:2} maxLength={3000} required={key==="title"} value={entry.fields[key]??""} onChange={e=>{review(false);edit({...entry,fields:{...entry.fields,[key]:e.target.value}});}}/></label>)}
        <label>診断への反映<select className="v3-field" value={entry.status} onChange={e=>edit({...entry,status:e.target.value as Entry["status"]})}>{Object.entries(states).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
        {entry.status==="active"&&<label className="block my-3"><input type="checkbox" required checked={checked} onChange={e=>review(e.target.checked)}/> 診断利用の許諾を確認し、診断に使う文章から社名・個人情報・機密情報を除きました。</label>}
        <button className="v3-btn" disabled={busy}>新しい版として保存</button>
        {history.length>0&&<details><summary>更新履歴・元の判定条件</summary>{history.map(h=><div key={h.revision}><b>第{h.revision}版　{h.created_at?.slice(0,10)}</b>　{h.fields.title} <button type="button" disabled={busy} onClick={()=>{edit({...entry,fields:{...h.fields},status:h.status});review(false);}}>この版を編集欄に復元</button>{!!h.original&&<details><summary>移行原本と判定条件</summary><pre className="whitespace-pre-wrap break-words">{JSON.stringify(h.original,null,2)}</pre></details>}</div>)}</details>}
      </form>}
    </>}{error&&<p role="status">{error}</p>}</section>;
}

