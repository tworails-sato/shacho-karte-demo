import {NextRequest,NextResponse} from "next/server";
import {validateInput} from "@/lib/v3/engine";
import {USAGE_TERMS_VERSION} from "@/lib/v3/answer-data";
import {V3_VERSION} from "@/lib/v3/questions";
import {funnelEvents,type FunnelEvent} from "@/lib/v3/funnel-data";
import {deferUsage,markFunnel} from "@/lib/v3/usage";
import {isV3Id,isV3Local,isV3Token,newV3Owner,ownedV3Report,V3_COOKIE,V3_COOKIE_AGE,v3Db,v3Enabled,v3Environment} from "@/lib/v3/release";

export const runtime="nodejs";
const empty=(status:number)=>new NextResponse(null,{status,headers:{"Cache-Control":"no-store"}});
export async function POST(request:NextRequest){
  if(!v3Enabled()||isV3Local(request.nextUrl.host))return empty(404);
  if(request.headers.get("origin")!==request.nextUrl.origin)return empty(403);
  try{
    const raw=await request.text();
    if(raw.length>16000)return empty(413);
    const body=JSON.parse(raw);
    if(!isV3Id(body?.attempt)||!funnelEvents.includes(body.event))return empty(400);
    const event:FunnelEvent=body.event;
    let owner=request.cookies.get(V3_COOKIE)?.value;
    const issued=!isV3Token(owner);
    if(issued){
      if(event!=="started")return empty(404);
      owner=newV3Owner();
    }
    if(!isV3Token(owner))return empty(404);
    if(event==="answered"&&(body.version!==V3_VERSION||body.termsVersion!==USAGE_TERMS_VERSION||validateInput(body.answers,body.attributes).length))return empty(400);
    if(event==="meeting_clicked"&&(!isV3Id(body.id)||!await ownedV3Report(owner,body.id)))return empty(404);
    const cookie=owner;
    deferUsage(()=>markFunnel(v3Db(),v3Environment(),cookie,body.attempt,event));
    const response=empty(204);
    if(issued)response.cookies.set(V3_COOKIE,cookie,{httpOnly:true,secure:true,sameSite:"lax",path:"/",maxAge:V3_COOKIE_AGE});
    return response;
  }catch{return empty(400);}
}
