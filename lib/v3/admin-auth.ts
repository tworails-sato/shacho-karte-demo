import "server-only";
import {createClient,type User} from "@supabase/supabase-js";
import type {NextRequest} from "next/server";
import {isV3Id,v3AdminAuthorized} from "./release";

export const v3AdminCookie="karte_v3_admin_session";
export const v3AdminCookieOptions={httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"strict",path:"/api/v3/admin"} as const;

function config(){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL, key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const id=process.env.V3_ADMIN_USER_ID?.trim().toLowerCase(), email=process.env.V3_ADMIN_EMAIL?.trim().toLowerCase();
  return url&&key&&id&&isV3Id(id)&&email?{url,key,id,email}:null;
}
function client(c:NonNullable<ReturnType<typeof config>>){
  return createClient(c.url,c.key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
    global:{fetch:(input,init)=>fetch(input,{...init,signal:AbortSignal.timeout(6000),cache:"no-store"})}});
}
function allowed(user:User|null,c:NonNullable<ReturnType<typeof config>>){
  return user?.id===c.id&&user.email?.toLowerCase()===c.email&&Boolean(user.email_confirmed_at);
}
export async function verifyV3Admin(request:NextRequest){
  if(process.env.V3_ADMIN_LEGACY_DISABLED!=="1"&&v3AdminAuthorized(request.headers.get("authorization")))return true;
  const c=config(),jwt=request.cookies.get(v3AdminCookie)?.value;
  if(!c||!jwt||jwt.length>3500)return false;
  try{const {data,error}=await client(c).auth.getUser(jwt);return !error&&allowed(data.user,c);}
  catch{return false;}
}
type SignInResult={status:200;accessToken:string;maxAge:number}|{status:401|429|503};
export async function signInV3Admin(email:string,password:string):Promise<SignInResult>{
  const c=config();
  if(!c)return {status:503};
  if(email.trim().toLowerCase()!==c.email)return {status:401};
  const {data,error}=await client(c).auth.signInWithPassword({email:c.email,password});
  if(error||!data.session||!allowed(data.user,c))return {status:error?.status===429?429:401};
  const {access_token,expires_in}=data.session;
  if(!access_token||access_token.length>3500||!Number.isFinite(expires_in)||expires_in<=0)return {status:503};
  return {status:200,accessToken:access_token,maxAge:Math.min(expires_in,3600)};
}

