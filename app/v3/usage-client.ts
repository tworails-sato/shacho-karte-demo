"use client";
import {attributionKeys,cleanAttribution,type Attribution,type FunnelEvent} from "@/lib/v3/funnel-data";

export function captureAttribution():Attribution{
  const from=(url:URL)=>Object.fromEntries(attributionKeys.map(key=>[key,url.searchParams.get(key)]));
  const current=new URL(window.location.href);
  let fallback:Record<string,unknown>={},referrer="";
  try{
    const previous=new URL(document.referrer);
    if(previous.origin===current.origin)fallback=from(previous);
    else referrer=previous.origin;
  }catch{}
  const direct=Object.fromEntries(Object.entries(from(current)).filter(([,v])=>v!==null));
  const entry=cleanAttribution({...fallback,...direct,referrer});
  try{
    const saved=cleanAttribution(JSON.parse(sessionStorage.getItem("karte-attribution")??"{}"));
    sessionStorage.setItem("karte-attribution",JSON.stringify({...saved,...entry}));
    return {...saved,...entry};
  }catch{return entry;}
}
let ephemeralAttempt:string|undefined;
export function funnelAttempt(){
  const generated=ephemeralAttempt??=crypto.randomUUID();
  try{
    const saved=localStorage.getItem("karte-funnel-attempt");
    if(saved)return saved;
    localStorage.setItem("karte-funnel-attempt",generated);
  }catch{}
  return generated;
}
export function resetFunnelAttempt(){
  ephemeralAttempt=undefined;
  try{localStorage.removeItem("karte-funnel-attempt");}catch{}
}
export function trackFunnel(event:FunnelEvent,extra:Record<string,unknown>={}){
  try{
    void fetch("/api/v3/funnel",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({...extra,event,attempt:funnelAttempt()}),keepalive:true}).catch(()=>{});
  }catch{/* Analytics must not block the assessment. */}
}
