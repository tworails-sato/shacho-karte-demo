import {NextRequest,NextResponse} from "next/server";
import {v3Enabled} from "@/lib/v3/release";
import {signInV3Admin,v3AdminCookie,v3AdminCookieOptions} from "@/lib/v3/admin-auth";

export const runtime="nodejs";
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});

export async function POST(request:NextRequest){
  if(!v3Enabled())return json({error:"利用できません。"},404);
  if(request.headers.get("origin")!==request.nextUrl.origin)return json({error:"送信元を確認できません。"},403);
  try{
    const raw=await request.text();
    if(raw.length>3000)return json({error:"入力を確認してください。"},400);
    const {email,password}=JSON.parse(raw)??{};
    if(typeof email!=="string"||email.length>254||typeof password!=="string"||!password||password.length>256)return json({error:"入力を確認してください。"},400);
    const result=await signInV3Admin(email,password);
    if(result.status!==200){
      if(result.status===503)return json({error:"メールログインを利用できません。"},503);
      if(result.status===429)return json({error:"しばらく待ってからお試しください。"},429);
      return json({error:"メールアドレスまたはパスワードを確認してください。"},401);
    }
    const res=json({ok:true});
    res.cookies.set(v3AdminCookie,result.accessToken,{...v3AdminCookieOptions,maxAge:result.maxAge});
    return res;
  }catch{return json({error:"ログインできませんでした。時間をおいてお試しください。"},503);}
}

export function DELETE(request:NextRequest){
  if(request.headers.get("origin")!==request.nextUrl.origin)return json({error:"送信元を確認できません。"},403);
  const res=json({ok:true});
  res.cookies.set(v3AdminCookie,"",{...v3AdminCookieOptions,maxAge:0});
  return res;
}

