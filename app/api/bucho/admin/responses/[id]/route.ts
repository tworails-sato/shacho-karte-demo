import { NextRequest, NextResponse } from "next/server";
import { hasBuchoAdminSession, isBuchoSameOrigin } from "@/lib/bucho/admin-auth";
import { isBuchoFeedback, isBuchoResponseId } from "@/lib/bucho/feedback";
import { getBuchoServerClient } from "@/lib/bucho/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!hasBuchoAdminSession(request)) return NextResponse.json({ error: "管理者ログインが必要です。" }, { status: 401 });
  const { id } = await params;
  if (!isBuchoResponseId(id)) return NextResponse.json({ error: "回答IDを確認してください。" }, { status: 400 });
  try {
    const supabase = getBuchoServerClient();
    const { data: response, error } = await supabase.from("bucho_responses")
      .select("id,answers_json,result_json,completed_at,logic_version,basic_info_json").eq("id", id).maybeSingle();
    if (error) throw error;
    if (!response) return NextResponse.json({ error: "回答が見つかりません。" }, { status: 404 });
    const { data: report, error: reportError } = await supabase.from("bucho_feedback_reports")
      .select("response_id,comments_json,version,updated_at").eq("response_id", id).maybeSingle();
    if (reportError) throw reportError;
    return NextResponse.json({ response, report }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    console.error("Bucho admin detail retrieval failed.");
    return NextResponse.json({ error: "詳細を取得できませんでした。設定とSQL適用状況を確認してください。" }, { status: 503 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!hasBuchoAdminSession(request)) return NextResponse.json({ error: "管理者ログインが必要です。" }, { status: 401 });
  if (!isBuchoSameOrigin(request)) return NextResponse.json({ error: "送信元を確認できません。" }, { status: 403 });
  const { id } = await params;
  if (!isBuchoResponseId(id)) return NextResponse.json({ error: "回答IDを確認してください。" }, { status: 400 });
  let body: { comments?: unknown; version?: unknown };
  try {
    const raw = await request.text();
    if (raw.length > 40000) return NextResponse.json({ error: "コメントが長すぎます。" }, { status: 413 });
    body = JSON.parse(raw);
    if (!body || typeof body !== "object") throw new Error();
  } catch {
    return NextResponse.json({ error: "入力形式を確認してください。" }, { status: 400 });
  }
  const { comments, version } = body;
  if (!isBuchoFeedback(comments) || !Number.isInteger(version) || Number(version) < 0) {
    return NextResponse.json({ error: "各コメントは4,000文字以内で入力してください。" }, { status: 400 });
  }
  try {
    const supabase = getBuchoServerClient();
    const record = { response_id: id, comments_json: comments, version: Number(version) + 1, updated_at: new Date().toISOString() };
    const query = version === 0
      ? supabase.from("bucho_feedback_reports").insert(record)
      : supabase.from("bucho_feedback_reports").update(record).eq("response_id", id).eq("version", version);
    const { data, error } = await query.select("response_id,comments_json,version,updated_at").maybeSingle();
    if (error?.code === "23503") return NextResponse.json({ error: "回答が見つかりません。" }, { status: 404 });
    if (error?.code === "23505" || (!error && !data)) return NextResponse.json({ error: "別の画面で更新されています。入力内容を控え、再読み込みして確認してください。" }, { status: 409 });
    if (error) throw error;
    return NextResponse.json({ report: data });
  } catch {
    console.error("Bucho feedback save failed.");
    return NextResponse.json({ error: "保存できませんでした。入力内容は残っています。" }, { status: 503 });
  }
}
