"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { BUCHO_BASIC_INFO_KEY, parseBuchoBasicInfo, type BuchoBasicInfo } from "@/lib/bucho/basic-info";
import { useRouter } from "next/navigation";
import { BUCHO_MOCK_STORAGE_KEY, createBuchoMockAnswers } from "@/lib/bucho/mock";
import { answerLabels } from "@/lib/diagnosis";
import { buchoQuestions, buchoThemes, type BuchoAnswers } from "@/lib/bucho/diagnosis";

export default function BuchoAssessmentForm({ mock = false }: { mock?: boolean }) {
  const router = useRouter();
  const [basicInfo, setBasicInfo] = useState<BuchoBasicInfo | null>(null);
  useEffect(() => {
    if (mock) return;
    try {
      const saved = parseBuchoBasicInfo(JSON.parse(sessionStorage.getItem(BUCHO_BASIC_INFO_KEY) || "null"));
      if (saved) { setBasicInfo(saved); return; }
    } catch { /* Missing or invalid information must be entered before answering. */ }
    router.replace("/bucho/basic-info");
  }, [mock, router]);
  const [answers, setAnswers] = useState<BuchoAnswers>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const tokenRef = useRef<string | null>(null);
  const submittingRef = useRef(false);
  const answeredCount = Object.keys(answers).length;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    if (answeredCount !== buchoQuestions.length) {
      setError("全36問に回答してください。");
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    setError("");
    try {
      if (mock) {
        sessionStorage.setItem(BUCHO_MOCK_STORAGE_KEY, JSON.stringify(answers));
        router.push("/bucho/mock/result");
        return;
      }
      if (!basicInfo) throw new Error("基本情報をご入力ください。");
      tokenRef.current ??= Array.from(crypto.getRandomValues(new Uint8Array(32)))
        .map((byte) => byte.toString(16).padStart(2, "0")).join("");
      const response = await fetch("/api/bucho/responses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers, token: tokenRef.current, basicInfo })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "回答を保存できませんでした。");
      router.push(payload.resultUrl);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "接続を確認し、再度お試しください。");
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  if (!mock && !basicInfo) return <main className="page-shell"><p role="status">基本情報を確認しています…</p></main>;
  return (
    <main className="page-shell">
      {mock && (
        <div className="mt-5 rounded-lg border border-[#F0C6B3] bg-[#FFF3EB] p-4">
          <p className="font-bold text-[#C24C19]">モック確認（DB保存なし）</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {(["high", "low", "mixed"] as const).map((pattern) => (
              <button key={pattern} type="button" disabled={submitting} className="secondary-button"
                onClick={() => {
                  setAnswers(createBuchoMockAnswers(pattern));
                  setError("");
                }}>
                {{ high: "全問4を入力", low: "全問1を入力", mixed: "ばらばらに入力" }[pattern]}
              </button>
            ))}
            <button type="button" className="secondary-button" disabled={submitting} onClick={() => setAnswers({})}>回答をクリア</button>
          </div>
        </div>
      )}
      <form onSubmit={submit} className="mx-auto max-w-4xl space-y-6">
        <div className="sticky top-[68px] z-10 -mx-4 border-b border-stone-200 bg-paper/95 px-4 py-4 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <p className="text-sm font-bold text-[#C24C19]">STEP 2</p>
          <div className="mt-1 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-3xl font-black text-ink">部長カルテ（36問）</h1>
              <p className="mt-2 text-sm text-stone-600">1：あてはまらない 〜 4：あてはまる で、現在の実態に近いものを選んでください。</p>
            </div>
            <p className="shrink-0 text-sm font-bold text-stone-700" aria-live="polite">{answeredCount}/36問 回答済み</p>
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-stone-200" role="progressbar" aria-label="回答の進捗" aria-valuemin={0} aria-valuemax={36} aria-valuenow={answeredCount}>
            <div className="h-full bg-[#C24C19] transition-all" style={{ width: `${answeredCount / 36 * 100}%` }} />
          </div>
        </div>
        {buchoThemes.map((theme, themeIndex) => (
          <section key={theme.id} className="panel overflow-hidden">
            <div className="border-b border-stone-200 bg-stone-50 px-4 py-4 sm:px-5">
              <p className="text-xs font-black text-accent">THEME {themeIndex + 1}</p>
              <h2 className="mt-1 text-xl font-black text-ink">{theme.name}</h2>
            </div>
            <div className="divide-y divide-stone-200">
              {theme.questions.map((question) => (
                <fieldset key={question.id} disabled={submitting} className="min-w-0 p-4 sm:p-5">
                  <legend className="float-left mb-3 w-full font-bold leading-7 text-stone-800">
                    <span className="mb-3 block"><span className="rounded-full bg-[#FFF3EB] px-2 py-1 text-xs font-black text-[#C24C19]">{theme.name}</span></span>
                    {question.order}. {question.text}
                  </legend>
                  <div className="clear-both grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {answerLabels.map((option) => (
                      <label key={option.value} className={`min-h-16 cursor-pointer rounded-md border px-3 py-3 text-center transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#C24C19] ${answers[question.id] === option.value ? "border-[#C24C19] bg-[#FFF3EB] text-[#C24C19]" : "border-stone-200 bg-white text-stone-700 hover:border-[#F0C6B3]"}`}>
                        <input className="sr-only" type="radio" name={question.id} value={option.value} required
                          checked={answers[question.id] === option.value}
                          onChange={() => {
                            tokenRef.current = null;
                            setAnswers((previous) => ({ ...previous, [question.id]: option.value }));
                          }} />
                        <span className="block text-lg font-black">{option.value}</span>
                        <span className="block text-xs font-bold">{option.label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>
          </section>
        ))}
        <div className="sticky bottom-0 -mx-4 border-t border-stone-200 bg-paper/95 px-4 py-4 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          {error && <p role="alert" className="mb-3 text-sm font-bold text-red-700">{error}</p>}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-bold">{answeredCount} / 36問 回答済み</p>
            <button type="submit" disabled={submitting} className="primary-button bucho-primary-button disabled:cursor-wait disabled:opacity-60">
              {submitting ? "保存中…" : "結果を見る"}
            </button>
          </div>
        </div>
      </form>
    </main>
  );
}
