import { NextRequest, NextResponse } from "next/server";
import { calculateBuchoResult, validateBuchoAnswers } from "@/lib/bucho/diagnosis";
import { getBuchoServerClient, hashBuchoToken, isBuchoToken } from "@/lib/bucho/server";
import { parseBuchoBasicInfo } from "@/lib/bucho/basic-info";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin !== request.nextUrl.origin) {
    return NextResponse.json({ error: "送信元を確認できませんでした。" }, { status: 403 });
  }
  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 12000) return NextResponse.json({ error: "送信内容が大きすぎます。" }, { status: 413 });
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "回答形式を確認してください。" }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "回答形式を確認してください。" }, { status: 400 });
  }
  const { token, answers } = body as Record<string, unknown>;
  const basicInfo = parseBuchoBasicInfo((body as Record<string, unknown>).basicInfo);
  if (!basicInfo) return NextResponse.json({ error: "会社名・氏名・メールアドレスなどの基本情報をご確認ください。" }, { status: 400 });
  if (!isBuchoToken(token) || !validateBuchoAnswers(answers)) {
    return NextResponse.json({ error: "全36問に1〜4で回答してください。" }, { status: 400 });
  }
  try {
    const result = calculateBuchoResult(answers);
    const supabase = getBuchoServerClient();
    const tokenHash = hashBuchoToken(token);
    const { error } = await supabase.from("bucho_responses").insert({
      result_token_hash: tokenHash,
      answers_json: answers,
      basic_info_json: basicInfo,
      result_json: result,
      logic_version: result.logicVersion
    });
    // A retry with the same token returns the original, immutable response.
    if (error && error.code !== "23505") throw error;
    return NextResponse.json({ resultUrl: `/bucho/result/${token}` }, {
      headers: { "Cache-Control": "no-store" }
    });
  } catch {
    console.error("Bucho response persistence failed.");
    return NextResponse.json({
      error: "回答を保存できませんでした。入力内容はこの画面に残っています。時間をおいて再度お試しください。"
    }, { status: 503 });
  }
}
