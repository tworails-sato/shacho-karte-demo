"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";

export default function BuchoAdminGate({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    fetch("/api/bucho/admin/session", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        setAuthenticated(data.authenticated === true);
        if (!data.configured) setError("BUCHO_ADMIN_PASSWORDをサーバー環境変数に設定してください（16文字以上）。");
      })
      .catch(() => setError("接続を確認して再読み込みしてください。"))
      .finally(() => setReady(true));
  }, []);

  async function login(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/bucho/admin/session", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setPassword(""); setAuthenticated(true);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "ログインできませんでした。");
    } finally { setBusy(false); }
  }
  async function logout() {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/bucho/admin/session", { method: "DELETE" });
      if (!response.ok) throw new Error("ログアウトできませんでした。");
      setAuthenticated(false);
    } catch {
      setError("ログアウトできませんでした。接続を確認してください。");
    } finally { setBusy(false); }
  }
  return (
    <>
      <header className="report-screen-only border-b border-stone-200 bg-white">
        <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-4" aria-label="診断サービス切り替え">
          <Link href="/admin" className="secondary-button">社長カルテ</Link>
          <Link href="/admin/bucho" className="secondary-button">部長カルテ</Link>
          <Link href="/bucho" className="text-sm font-bold text-[#C24C19]">部長カルテLP</Link>
          {authenticated && <button type="button" className="secondary-button ml-auto" disabled={busy} onClick={logout}>ログアウト</button>}
        </nav>
      </header>
      {!ready ? <p className="page-shell">認証を確認しています…</p> : authenticated ? (
        <>{error && <p role="alert" className="mx-auto max-w-6xl p-4 text-red-700">{error}</p>}{children}</>
      ) : (
        <main className="page-shell">
          <form onSubmit={login} className="panel mx-auto max-w-md space-y-4 p-6">
            <h1 className="text-2xl font-black">部長カルテ 管理者ログイン</h1>
            <label className="block font-bold">管理者パスワード
              <input type="password" autoComplete="current-password" required maxLength={1000} value={password}
                onChange={(event) => setPassword(event.target.value)} className="field mt-2" />
            </label>
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <button type="submit" disabled={busy} className="primary-button">{busy ? "確認中…" : "ログイン"}</button>
          </form>
        </main>
      )}
    </>
  );
}
