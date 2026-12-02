"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import BuchoResultView from "../../result/BuchoResultView";
import { calculateBuchoResult, validateBuchoAnswers, type BuchoResult } from "@/lib/bucho/diagnosis";
import { BUCHO_MOCK_STORAGE_KEY, createBuchoMockAnswers, type BuchoMockPattern } from "@/lib/bucho/mock";

export default function BuchoMockResultPage() {
  const [result, setResult] = useState<BuchoResult | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    try {
      const answers: unknown = JSON.parse(sessionStorage.getItem(BUCHO_MOCK_STORAGE_KEY) || "null");
      if (validateBuchoAnswers(answers)) setResult(calculateBuchoResult(answers));
    } catch {
      setError("モックの回答を読み込めませんでした。テストパターンを選択してください。");
    }
    setReady(true);
  }, []);

  function selectPattern(pattern: BuchoMockPattern) {
    const answers = createBuchoMockAnswers(pattern);
    setResult(calculateBuchoResult(answers));
    setError("");
    try {
      sessionStorage.setItem(BUCHO_MOCK_STORAGE_KEY, JSON.stringify(answers));
    } catch {
      setError("このブラウザーではモック回答を保持できません。表示中の結果は確認できます。");
    }
  }
  return (
    <>
      <div className="mx-auto max-w-5xl px-4 pt-6 sm:px-6">
        <div className="flex flex-wrap gap-2">
          {(["high", "low", "mixed"] as const).map((pattern) => (
            <button key={pattern} type="button" className="secondary-button" onClick={() => selectPattern(pattern)}>
              {{ high: "全問4の結果", low: "全問1の結果", mixed: "ばらばらの結果" }[pattern]}
            </button>
          ))}
        </div>
        {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
        {!result && <p className="mt-4">{ready ? "上のテストパターンを選ぶか、回答画面から36問に回答してください。" : "回答を読み込んでいます…"}</p>}
        {!result && <Link href="/bucho/mock" className="mt-3 inline-block text-[#C24C19] underline">回答画面へ</Link>}
      </div>
      {result && <BuchoResultView result={result} />}
    </>
  );
}
