import {NextRequest,NextResponse} from "next/server";
import {randomUUID} from "node:crypto";
import {v3Db,v3Enabled,v3Environment} from "@/lib/v3/release";
import {verifyV3Admin} from "@/lib/v3/admin-auth";
import {caseLabels,knowledgeLabels,kinds,states,type Entry} from "@/lib/v3/library-fields";
import {seedLibrary,related} from "@/lib/v3/library";
import {registry} from "@/lib/v3/knowledge-registry";
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});
const auth=async(r:NextRequest)=>!v3Enabled()?json({error:"利用できません"},404):!await verifyV3Admin(r)?json({error:"管理画面にログインしてください"},401):null;
export async function GET(r:NextRequest){
  const denied=await auth(r);if(denied)return denied;
  const id=r.nextUrl.searchParams.get("id");
  try{
    const db=v3Db(),env=v3Environment();
    const q=id?db.from("v3_library_revisions").select("id,revision,kind,status,fields,created_at,original").eq("environment",env).eq("id",id).order("revision",{ascending:false}):
      db.from("v3_library_current").select("id,revision,kind,status,fields,created_at").eq("environment",env).order("id");
    const {data,error}=await q;if(error)throw error;return json({data,generationEnabled:process.env.V3_LIBRARY_ENABLED==="1"});
  }catch{return json({error:"実学を取得できません。移行SQLと接続先を確認してください。"},503);}
}
export async function POST(r:NextRequest){
  const denied=await auth(r);if(denied)return denied;
  if(r.headers.get("origin")!==r.nextUrl.origin)return json({error:"Origin mismatch"},403);
  try{
    const raw=await r.text();if(raw.length>48000)return json({error:"入力が長すぎます"},413);
    const body=JSON.parse(raw),db=v3Db(),environment=v3Environment(),table="v3_library_revisions";
    if(body.action==="seed"){
      const {error}=await db.from(table).insert(seedLibrary(environment));
      if(error&&error.code!=="23505")throw error;return json({ok:true});
    }
    const {kind,status,fields,revision}=body as Entry;
    if(!Object.hasOwn(kinds,kind)||!Object.hasOwn(states,status)||!Number.isSafeInteger(revision)||revision<0||!fields||typeof fields!=="object"||Array.isArray(fields))return json({error:"形式を確認してください"},400);
    const keys=["title","related",...Object.keys(kind==="case"?caseLabels:knowledgeLabels)];
    if(Object.entries(fields).some(([k,v])=>!keys.includes(k)||typeof v!=="string"||v.length>3000)||!fields.title?.trim())return json({error:"タイトルと各項目の長さを確認してください"},400);
    const id=revision===0?(kind==="case"?"CASE-":"K-")+randomUUID():body.id;
    const seed=registry?.records.find(k=>k.id===id);
    if(!registry||related(fields).some(id=>!registry?.rules.some(rule=>rule.id===id)))return json({error:"関連IDには検知条件のある中核実学を指定してください"},400);
    if(status==="active"&&(!body.reviewed||(!seed&&!related(fields).length)||(kind==="case"?![fields.publicChallenge,fields.publicAction,fields.publicOutcome].every(s=>s?.trim()):!fields.originalInsight?.trim())))
      return json({error:"有効化には送信内容の確認、本文、追加項目の関連IDが必要です"},400);
    if(status==="active"&&Object.entries(fields).some(([k,v])=>(kind!=="case"||k.startsWith("public"))&&/(?:[\w.+-]+@[\w.-]+\.[a-z]{2,}|https?:\/\/|株式会社|合同会社|\b0\d{1,4}-\d{1,4}-\d{4}\b)/i.test(v)))return json({error:"診断用の文章に連絡先や企業を特定する表記を含めないでください"},400);
    if(revision){
      const {data,error}=await db.from("v3_library_current").select("revision,kind").eq("environment",environment).eq("id",id).maybeSingle();
      if(error)throw error;if(!data||data.revision!==revision||data.kind!==kind)return json({error:"先に更新されています。読み直してください"},409);
    }
    const {error}=await db.from(table).insert({environment,id,kind,status,fields,revision:revision+1});
    if(error?.code==="23505")return json({error:"同時更新を検出しました"},409);
    if(error)throw error;return json({ok:true,id});
  }catch{return json({error:"保存できませんでした。内容・移行状況をご確認ください"},503);}
}

