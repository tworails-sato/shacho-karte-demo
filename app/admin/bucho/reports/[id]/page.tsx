"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import BuchoResultView from "@/app/bucho/result/BuchoResultView";
import { buchoQuestions, buchoTextFields, type BuchoTypeText } from "@/lib/bucho/diagnosis";
import { emptyBuchoFeedback, type BuchoAdminResponse, type BuchoFeedbackReport } from "@/lib/bucho/feedback";

export default function BuchoAdminReportPage() {
  const { id } = useParams<{ id: string }>();
  const [response, setResponse] = useState<BuchoAdminResponse | null>(null);
  const [comments, setComments] = useState<BuchoTypeText>({ ...emptyBuchoFeedback });
  const [saved, setSaved] = useState<BuchoTypeText>({ ...emptyBuchoFeedback });
  const [version, setVersion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const dirty = buchoTextFields.some(([key]) => comments[key] !== saved[key]);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError(""); setResponse(null);
    fetch(`/api/bucho/admin/responses/${id}`, { cache: "no-store", signal: controller.signal })
      .then(async (result) => {
        const data = await result.json() as { response?: BuchoAdminResponse; report?: BuchoFeedbackReport; error?: string };
        if (!result.ok || !data.response) throw new Error(data.error || "取得できませんでした。");
        const initial = { ...emptyBuchoFeedback, ...data.report?.comments_json };
        setResponse(data.response); setComments(initial); setSaved(initial);
        setVersion(data.report?.version || 0);
      })
      .catch((failure) => { if (!controller.signal.aborted) setError(failure.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [id]);
  useEffect(() => {
    function beforeUnload(event: BeforeUnloadEvent) {
      if (dirty) { event.preventDefault(); event.returnValue = ""; }
    }
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [dirty]);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true); setError(""); setMessage("");
    try {
      const result = await fetch(`/api/bucho/admin/responses/${id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ comments, version })
      });
      const data = await result.json();
      if (!result.ok) throw new Error(data.error || "保存できませんでした。");
      setSaved(data.report.comments_json); setVersion(data.report.version);
      setMessage("FBレポートを保存しました。");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "保存できませんでした。");
    } finally { setSaving(false); }
  }
  return (
    <main className="mx-auto max-w-[1440px] px-4 py-6">
      <div className="report-screen-only mb-5 flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-sm font-bold text-[#C24C19]">BUCHO KARTE ADMIN</p><h1 className="mt-2 text-2xl font-black">回答詳細・FBレポート</h1></div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/bucho" className="secondary-button" onClick={(event) => { if (dirty && !window.confirm("未保存の内容があります。一覧へ戻りますか？")) event.preventDefault(); }}>一覧へ戻る</Link>
          <button type="button" className="secondary-button" disabled={!response} onClick={() => window.print()}>印刷する</button>
        </div>
      </div>
      {loading && <p role="status">回答を読み込んでいます…</p>}
      {error && <p role="alert" className="report-screen-only mb-4 rounded-lg bg-red-50 p-4 text-red-700">{error} <Link href="/admin/bucho" target="_blank" rel="noopener" className="underline">ログインを確認する</Link></p>}
      {response && (
        <>
          <details className="report-screen-only panel mb-5 p-4">
            <summary className="cursor-pointer font-bold">回答データ（36問）</summary>
            <p className="mt-3 break-all text-xs text-stone-600">回答ID：{response.id} ／ 回答日時：{new Date(response.completed_at).toLocaleString("ja-JP")}</p>
            <dl className="mt-4 divide-y divide-stone-200">
              {buchoQuestions.map((question) => (
                <div key={question.id} className="flex items-start justify-between gap-4 py-3 text-sm">
                  <dt>{question.order}. {question.text}</dt><dd className="shrink-0 font-bold">{response.answers_json[question.id]} / 4</dd>
                </div>
              ))}
            </dl>
          </details>
          <div className="grid items-start gap-6 xl:grid-cols-[340px_minmax(0,1fr)]">
            <form onSubmit={save} className="report-screen-only panel space-y-4 p-5">
              <h2 className="text-xl font-black">FBコメント編集</h2>
              {buchoTextFields.map(([key, label]) => (
                <label key={key} className="block text-sm font-bold">{label}
                  <textarea className="field mt-2 min-h-28" value={comments[key]} maxLength={4000} disabled={saving}
                    onChange={(event) => setComments((previous) => ({ ...previous, [key]: event.target.value }))} />
                </label>
              ))}
              {message && <p role="status" className="text-sm font-bold text-[#C24C19]">{message}</p>}
              {dirty && <p className="text-xs text-stone-600">未保存の変更があります</p>}
              <button type="submit" disabled={saving} className="primary-button w-full">{saving ? "保存中…" : "FBレポート保存"}</button>
              <button type="button" disabled={saving || !dirty} className="secondary-button w-full" onClick={() => {
                if (window.confirm("編集内容を最後に保存した状態へ戻しますか？")) { setComments({ ...saved }); setError(""); setMessage(""); }
              }}>元に戻す</button>
            </form>
            <div className="min-w-0"><BuchoResultView result={response.result_json} feedback={comments} basicInfo={response.basic_info_json} embedded /></div>
          </div>
        </>
      )}
    </main>
  );
}
