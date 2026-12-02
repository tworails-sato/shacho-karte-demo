"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { BuchoAdminResponse } from "@/lib/bucho/feedback";
import { buchoThemes } from "@/lib/bucho/diagnosis";

type ListRow = Omit<BuchoAdminResponse, "answers_json">;

export default function BuchoAdminPage() {
  const [rows, setRows] = useState<ListRow[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError("");
    fetch(`/api/bucho/admin/responses?page=${page}`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        setRows(data.rows); setTotal(data.total);
      })
      .catch((failure) => { if (!controller.signal.aborted) setError(failure.message || "取得できませんでした。"); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [page]);
  const visible = rows.filter((row) =>
    `${row.id} ${row.completed_at} ${row.result_json.mainType.name} ${row.basic_info_json?.companyName || ""} ${row.basic_info_json?.name || ""} ${row.basic_info_json?.email || ""}`.toLowerCase().includes(query.trim().toLowerCase()));

  function exportCsv() {
    function cell(value: unknown) {
      const text = String(value ?? "");
      const safe = /^[=+\-@\t\r\n]/.test(text) ? "'" + text : text;
      return '"' + safe.replaceAll('"', '""') + '"';
    }
    const matrix = [
      ["回答ID", "回答日時", "会社名", "氏名", "メールアドレス", "部署名", "役職", "マネジメント人数", "タイプ", "事業を動かす力", "人を動かす力", "経営とつながる力", ...buchoThemes.map((theme) => theme.name)],
      ...visible.map((row) => [row.id, row.completed_at, row.basic_info_json?.companyName, row.basic_info_json?.name, row.basic_info_json?.email,
        row.basic_info_json?.department, row.basic_info_json?.position, row.basic_info_json?.managementSize, row.result_json.mainType.name,
        ...row.result_json.domainScores.map((domain) => domain.score.toFixed(2)),
        ...buchoThemes.map((theme) => row.result_json.themeScores.find((score) => score.id === theme.id)?.score.toFixed(2) || "")])
    ];
    const url = URL.createObjectURL(new Blob(["\uFEFF" + matrix.map((line) => line.map(cell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = `bucho-responses-page-${page}.csv`; anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <main className="page-shell space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-sm font-bold text-[#C24C19]">BUCHO KARTE ADMIN</p><h1 className="mt-2 text-3xl font-black">部長カルテ 回答一覧</h1><p className="mt-2 text-sm text-stone-600">回答 {total}件</p></div>
        <button type="button" className="secondary-button" disabled={loading || !!error || visible.length === 0} onClick={exportCsv}>表示中の回答をCSV出力</button>
      </div>
      <label className="block max-w-md text-sm font-bold">このページ内を検索
        <input className="field mt-2" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="会社名・氏名・メール・回答ID・タイプ" />
      </label>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">{error} <Link href="/admin/bucho" target="_blank" rel="noopener" className="underline">ログインを確認する</Link></p>}
      {loading ? <p role="status">回答を読み込んでいます…</p> : !error && (
        <div className="space-y-3">
          {visible.length === 0 && <p className="panel p-5">該当する回答はありません。</p>}
          {visible.map((row) => (
            <article key={row.id} className="panel grid gap-4 p-5 md:grid-cols-[1fr_1fr_auto]">
              <div className="min-w-0"><p className="break-words font-bold">{row.basic_info_json?.companyName || "基本情報未取得"} {row.basic_info_json?.name}</p>
                {row.basic_info_json && <><p className="mt-1 break-all text-sm">{row.basic_info_json.email}</p><p className="mt-1 text-xs text-stone-600">{[row.basic_info_json.department, row.basic_info_json.position, row.basic_info_json.managementSize].filter(Boolean).join(" ／ ")}</p></>}
                <p className="mt-2 text-sm">{new Date(row.completed_at).toLocaleString("ja-JP")}</p><p className="mt-2 break-all text-xs text-stone-500">{row.id}</p></div>
              <div><p className="font-black text-[#C24C19]">{row.result_json.mainType.name}</p><p className="mt-2 text-sm leading-6">{row.result_json.domainScores.map((domain) => `${domain.name} ${domain.score.toFixed(2)}`).join(" ／ ")}</p></div>
              <Link href={`/admin/bucho/reports/${row.id}`} className="secondary-button self-center">詳細・FB作成</Link>
            </article>
          ))}
        </div>
      )}
      <div className="flex items-center justify-between gap-3">
        <button className="secondary-button" type="button" disabled={loading || page === 1} onClick={() => setPage(page - 1)}>前へ</button>
        <span className="text-sm">{page} / {Math.max(1, Math.ceil(total / 50))}</span>
        <button className="secondary-button" type="button" disabled={loading || page * 50 >= total} onClick={() => setPage(page + 1)}>次へ</button>
      </div>
    </main>
  );
}
