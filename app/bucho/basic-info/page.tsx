"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { BUCHO_BASIC_INFO_KEY, emptyBuchoBasicInfo, managementSizeOptions, parseBuchoBasicInfo } from "@/lib/bucho/basic-info";

const fields = [
  { key: "companyName", label: "会社名", type: "text", autocomplete: "organization", required: true },
  { key: "name", label: "氏名", type: "text", autocomplete: "name", required: true },
  { key: "email", label: "メールアドレス", type: "email", autocomplete: "email", required: true },
  { key: "department", label: "部署名", type: "text", autocomplete: "off", required: false },
  { key: "position", label: "役職", type: "text", autocomplete: "organization-title", required: false }
] as const;

export default function BuchoBasicInfoPage() {
  const router = useRouter();
  const [info, setInfo] = useState({ ...emptyBuchoBasicInfo });
  const [error, setError] = useState("");
  useEffect(() => {
    try {
      const saved = parseBuchoBasicInfo(JSON.parse(sessionStorage.getItem(BUCHO_BASIC_INFO_KEY) || "null"));
      if (saved) setInfo(saved);
    } catch { /* A fresh form remains available when storage cannot be read. */ }
  }, []);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = parseBuchoBasicInfo(info);
    if (!normalized) { setError("会社名・氏名・メールアドレスと入力文字数をご確認ください。"); return; }
    try {
      sessionStorage.setItem(BUCHO_BASIC_INFO_KEY, JSON.stringify(normalized));
      router.push("/bucho/assessment");
    } catch { setError("ブラウザの保存設定をご確認のうえ、再度お試しください。"); }
  }
  return (
    <main className="page-shell">
      <form className="panel mx-auto max-w-3xl space-y-6 p-5 sm:p-8" onSubmit={submit}>
        <header>
          <p className="text-sm font-bold text-[#C24C19]">STEP 1</p>
          <h1 className="mt-2 text-3xl font-black text-ink">基本情報の入力</h1>
          <p className="mt-3 text-sm leading-7 text-stone-600">診断を始める前に、基本情報をご入力ください。</p>
        </header>
        <div className="grid gap-5 sm:grid-cols-2">
          {fields.map((field) => (
            <label key={field.key} className={`block text-sm font-bold ${field.key === "email" ? "sm:col-span-2" : ""}`}>
              {field.label}<span className={`ml-2 text-xs ${field.required ? "text-[#C24C19]" : "text-stone-500"}`}>{field.required ? "必須" : "任意"}</span>
              <input className="field mt-2" type={field.type} name={field.key} autoComplete={field.autocomplete}
                required={field.required} maxLength={field.key === "email" ? 254 : 100} value={info[field.key]}
                onChange={(event) => setInfo((previous) => ({ ...previous, [field.key]: event.target.value }))} />
            </label>
          ))}
          <label className="block text-sm font-bold">マネジメント人数<span className="ml-2 text-xs text-stone-500">任意</span>
            <select className="field mt-2" name="managementSize" value={info.managementSize}
              onChange={(event) => setInfo((previous) => ({ ...previous, managementSize: event.target.value }))}>
              <option value="">選択してください</option>
              {managementSizeOptions.map((size) => <option key={size} value={size}>{size}</option>)}
            </select>
          </label>
        </div>
        {error && <p role="alert" className="text-sm font-bold text-red-700">{error}</p>}
        <button type="submit" className="primary-button bucho-primary-button w-full sm:w-auto">診断をはじめる</button>
      </form>
    </main>
  );
}
