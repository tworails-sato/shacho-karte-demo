import { NextRequest, NextResponse } from "next/server";
import {
  BUCHO_ADMIN_COOKIE, BUCHO_ADMIN_SESSION_SECONDS, createBuchoAdminSession,
  hasBuchoAdminSession, isBuchoAdminConfigured, isBuchoSameOrigin, verifyBuchoAdminPassword
} from "@/lib/bucho/admin-auth";

export const runtime = "nodejs";
const attempts = new Map<string, { count: number; until: number }>();

export async function GET(request: NextRequest) {
  return NextResponse.json({ authenticated: hasBuchoAdminSession(request), configured: isBuchoAdminConfigured() },
    { status: hasBuchoAdminSession(request) ? 200 : 401, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  if (!isBuchoSameOrigin(request)) return NextResponse.json({ error: "送信元を確認できません。" }, { status: 403 });
  if (!isBuchoAdminConfigured()) return NextResponse.json({ error: "管理者パスワードをサーバー環境変数に設定してください（16文字以上）。" }, { status: 503 });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  for (const [key, value] of attempts) if (value.until < now) attempts.delete(key);
  const previous = attempts.get(ip);
  if (previous && previous.count >= 5) return NextResponse.json({ error: "時間をおいて再度お試しください。" }, { status: 429 });
  let password: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 2000) return NextResponse.json({ error: "入力内容を確認してください。" }, { status: 400 });
    password = JSON.parse(raw).password;
  } catch {
    return NextResponse.json({ error: "入力内容を確認してください。" }, { status: 400 });
  }
  if (!verifyBuchoAdminPassword(password)) {
    attempts.set(ip, { count: (previous?.count || 0) + 1, until: previous?.until || now + 15 * 60 * 1000 });
    return NextResponse.json({ error: "パスワードを確認してください。" }, { status: 401 });
  }
  attempts.delete(ip);
  const response = NextResponse.json({ authenticated: true });
  response.cookies.set(BUCHO_ADMIN_COOKIE, createBuchoAdminSession(), {
    httpOnly: true, secure: process.env.NODE_ENV === "production",
    sameSite: "strict", path: "/api/bucho/admin", maxAge: BUCHO_ADMIN_SESSION_SECONDS
  });
  return response;
}

export async function DELETE(request: NextRequest) {
  if (!isBuchoSameOrigin(request)) return NextResponse.json({ error: "送信元を確認できません。" }, { status: 403 });
  const response = NextResponse.json({ ok: true });
  response.cookies.set(BUCHO_ADMIN_COOKIE, "", { path: "/api/bucho/admin", maxAge: 0, httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production" });
  return response;
}
