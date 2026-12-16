export const funnelEvents=["started","answered","meeting_clicked"] as const;
export type FunnelEvent=(typeof funnelEvents[number])|"result_registered";
export const attributionKeys=["utm_source","utm_medium","utm_campaign"] as const;
export type Attribution=Partial<Record<(typeof attributionKeys)[number]|"referrer",string>>;

export function cleanAttribution(raw:unknown):Attribution {
  if(!raw||typeof raw!=="object")return {};
  const src=raw as Record<string,unknown>,out:Attribution={};
  for(const key of attributionKeys){
    const v=src[key];
    if(typeof v==="string"&&/^[a-z0-9][a-z0-9_-]{0,47}$/i.test(v)&&!/\d{7}|^[a-f\d]{8}-[a-f\d]{4}-/i.test(v))out[key]=v;
  }
  if(typeof src.referrer==="string"){
    try{
      const url=new URL(src.referrer.includes("://")?src.referrer:"https://"+src.referrer),host=url.hostname;
      if(["https:","http:"].includes(url.protocol)&&!url.username&&!url.password&&
        /^(?:[a-z\d-]+\.)+[a-z]{2,24}$/i.test(host)&&host.length<=100&&host!=="karte.ceo-sherpa.com")out.referrer=host;
    }catch{}
  }
  return out;
}
