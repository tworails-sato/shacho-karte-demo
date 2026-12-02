import { NextRequest, NextResponse } from "next/server";
import { hasBuchoAdminSession } from "@/lib/bucho/admin-auth";
import { getBuchoServerClient } from "@/lib/bucho/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!hasBuchoAdminSession(request)) return NextResponse.json({ error: "管理者ログインが必要です。" }, { status: 401 });
  const page = Number(request.nextUrl.searchParams.get("page") || 1);
  if (!Number.isInteger(page) || page < 1 || page > 100000) return NextResponse.json({ error: "ページ番号を確認してください。" }, { status: 400 });
  try {
    const { data, error, count } = await getBuchoServerClient().from("bucho_responses")
      .select("id,completed_at,logic_version,result_json,basic_info_json", { count: "exact" })
      .order("completed_at", { ascending: false }).order("id", { ascending: false })
      .range((page - 1) * 50, page * 50 - 1);
    if (error) throw error;
    return NextResponse.json({ rows: data, total: count, page }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    console.error("Bucho admin listing failed.");
    return NextResponse.json({ error: "回答を取得できませんでした。Supabaseの設定とSQL適用状況を確認してください。" }, { status: 503 });
  }
}
