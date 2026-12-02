import Link from "next/link";
import BuchoResultView from "../BuchoResultView";
import type { BuchoResult } from "@/lib/bucho/diagnosis";
import type { BuchoBasicInfo } from "@/lib/bucho/basic-info";
import { getBuchoServerClient, hashBuchoToken, isBuchoToken } from "@/lib/bucho/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const metadata = { referrer: "no-referrer" as const };

export default async function BuchoResultPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let result: BuchoResult | null = null;
  let basicInfo: BuchoBasicInfo | null = null;
  let loadFailed = false;
  if (isBuchoToken(token)) {
    try {
      const { data, error } = await getBuchoServerClient().from("bucho_responses")
        .select("result_json,basic_info_json").eq("result_token_hash", hashBuchoToken(token)).maybeSingle();
      if (error) throw error;
      result = data?.result_json as BuchoResult | null;
      basicInfo = data?.basic_info_json as BuchoBasicInfo | null;
    } catch {
      console.error("Bucho result retrieval failed.");
      loadFailed = true;
    }
  }
  if (!result) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12">
        <h1 className="text-2xl font-bold">{loadFailed ? "結果を読み込めませんでした" : "診断結果が見つかりません"}</h1>
        <p className="mt-4">{loadFailed ? "時間をおいて、このページを再読み込みしてください。" : "結果URLを確認してください。"}</p>
        <Link href="/bucho" className="mt-6 inline-block font-bold text-[#C24C19] underline">部長カルテへ</Link>
      </main>
    );
  }
  return <BuchoResultView result={result} basicInfo={basicInfo} />;
}
