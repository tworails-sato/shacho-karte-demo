import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import Link from "next/link";
import Image from "next/image";
import "./v3.css";
import "./v3-polish.css";
import { isV3Local,v3Enabled } from "@/lib/v3/release";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title:"社長カルテ Light V3 ローカル検証", robots:{index:false,follow:false}, referrer:"no-referrer", description:"社長カルテ Light V3のローカル検証用プロトタイプ" };
export default async function V3Layout({children}:{children:React.ReactNode}) {
  const host=(await headers()).get("host") || "";
  const local=isV3Local(host);
  if(!local&&!v3Enabled())notFound();
  return <div className="v3-app"><header className="v3-header"><div className="v3-header-inner"><Link href="/v3" className="v3-brand"><Image src="/images/shacho-karte-logo.png" alt="" width={80} height={44} /><span>社長カルテ <small>Light V3</small></span></Link>{local&&<span className="v3-label">ローカル検証</span>}</div></header>{children}<footer className="v3-footer">© Two rails　社長カルテ Light V3{local?" ／ ローカル検証用":""}</footer></div>;
}
