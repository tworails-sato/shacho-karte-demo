import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import V3ResultView from "../../V3ResultView";
import { isV3Id,ownedV3Report,V3_COOKIE,v3Enabled } from "@/lib/v3/release";

export default async function StoredV3Result({params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  if(!v3Enabled()||!isV3Id(id))notFound();
  const token=(await cookies()).get(V3_COOKIE)?.value??"";
  const report=await ownedV3Report(token,id);
  if(!report)notFound();
  return <V3ResultView report={report} diagnosisId={id}/>;
}
