"use client";

import { Compass, Hand, Lightbulb, Network, Settings, Users } from "lucide-react";
import {
  buchoTextFields, buchoThemeDescriptions, buchoTypeTexts, buchoTypes, type BuchoResult, type BuchoTypeText
} from "@/lib/bucho/diagnosis";
import BuchoRadar from "../BuchoRadar";
import type { BuchoBasicInfo } from "@/lib/bucho/basic-info";

const typeIcons: Record<string, typeof Compass> = {
  "hands-on": Hand, strategy: Compass, coaching: Users,
  challenge: Lightbulb, operations: Settings, hub: Network
};

export default function BuchoResultView({ result, feedback, basicInfo, embedded = false }: { result: BuchoResult; feedback?: BuchoTypeText; basicInfo?: BuchoBasicInfo | null; embedded?: boolean }) {
  const Container = embedded ? "article" : "main";
  const template = buchoTypeTexts[result.mainType.id];
  const typeText = Object.fromEntries(buchoTextFields.map(([key]) => [
    key, feedback?.[key] || template?.[key] || ""
  ])) as BuchoTypeText;
  const sortedTypes = [...result.typeScores].sort((a, b) => b.score - a.score);
  const subType = sortedTypes[1];
  const mainDefinition = buchoTypes.find((type) => type.id === result.mainType.id);
  const basisThemes = result.themeScores.filter((theme) =>
    mainDefinition?.themes.some((id) => id === theme.id)
  ).sort((a, b) => b.score - a.score);
  const topThemes = [...result.themeScores].sort((a, b) => b.score - a.score).slice(0, 3);
  const description = buchoThemeDescriptions[result.lowestTheme.id];
  const MainIcon = typeIcons[result.mainType.id] || Compass;
  const SubIcon = typeIcons[subType.id] || Compass;
  return (
    <Container className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="report-preview rounded-lg bg-white p-6 shadow-soft">
        <header className="border-b border-stone-200 pb-5">
          <p className="text-sm font-bold text-[#C24C19]">BUCHO KARTE · 社長カルテシリーズ</p>
          <h1 className="mt-2 text-2xl font-black leading-tight sm:text-3xl">部長カルテ フィードバックレポート</h1>
          <p className="mt-3 text-sm font-bold leading-7 text-stone-600">36問の自己回答から、部長としての現在地とマネジメントの傾向を整理します。対話で確認したいテーマを見つけるための資料です。</p>
          <p className="mt-3 text-sm text-stone-600">36問／12テーマ／4段階回答</p>
        </header>
        {basicInfo && <section className="mt-5 rounded-lg border border-stone-200 p-5">
          <h2 className="text-lg font-black">基本情報</h2>
          <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
            {([["会社名", basicInfo.companyName], ["氏名", basicInfo.name], ["メールアドレス", basicInfo.email], ["部署名", basicInfo.department], ["役職", basicInfo.position], ["マネジメント人数", basicInfo.managementSize]] as const).map(([label, value]) =>
              <div key={label} className="min-w-0"><dt className="text-xs text-stone-500">{label}</dt><dd className="mt-1 break-words font-bold">{value || "未入力"}</dd></div>)}
          </dl>
        </section>}
        <section className="mt-5 rounded-lg border border-[#C24C19]/20 bg-[#FFF3EB] p-5">
          <p className="text-xs font-bold text-[#C24C19]">SUMMARY</p>
          <h2 className="mt-1 text-xl font-black text-[#242424]">現在地・サマリ</h2>
          <p className="mt-3 whitespace-pre-wrap font-bold leading-8 text-[#242424]">{typeText?.summary || "タイプ別のサマリは準備中です。"}</p>
        </section>
        <section className="mt-5 rounded-lg border border-stone-200 bg-stone-50 p-5">
          <p className="text-xs font-bold text-[#C24C19]">MANAGEMENT STYLE</p>
          <h2 className="mt-1 text-xl font-black text-[#242424]">現在のマネジメントスタイル</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-[1.35fr_0.65fr]">
            <article className="rounded-2xl border border-stone-200 bg-stone-50 p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <div className="inline-flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-white/85 text-[#C24C19] shadow-sm">
                  <MainIcon className="h-11 w-11" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-black text-[#C24C19]">メインスタイル</p>
                  <p className="mt-1 text-3xl font-black leading-tight text-[#242424]">{result.mainType.name}</p>
                </div>
              </div>
            </article>
            <article className="rounded-xl border border-stone-200 bg-stone-50 p-4">
              <div className="flex items-start gap-3">
                <div className="rounded-full bg-white/80 p-3"><SubIcon className="h-6 w-6 text-[#C24C19]" aria-hidden="true" /></div>
                <div>
                  <p className="text-xs font-black">次に強く表れているスタイル</p>
                  <p className="mt-1 text-lg font-black leading-snug">{subType.name}</p>
                </div>
              </div>
            </article>
          </div>
        </section>
        <section className="mt-5 rounded-lg border border-stone-200 p-5">
          <h2 className="text-xl font-black">6タイプスコア</h2>
          <p className="mt-2 text-sm leading-7 text-stone-600">対応するテーマの平均を、4点満点で表示しています。</p>
          <div className="mt-4 space-y-4">
            {sortedTypes.map((type, index) => {
              const Icon = typeIcons[type.id] || Compass;
              return (
                <div key={type.id}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Icon className="h-5 w-5 shrink-0 text-[#C24C19]" aria-hidden="true" />
                      <span className="font-bold">{type.name}</span>
                      {index < 2 && <span className="rounded bg-stone-50 px-2 py-1 text-xs font-bold text-[#C24C19]">{index === 0 ? "メイン" : "サブ"}</span>}
                    </div>
                    <span className="font-black">{type.score.toFixed(1)} / 4</span>
                  </div>
                  <div className="mt-3 h-2.5 rounded-full bg-stone-100" role="meter" aria-valuemin={0} aria-valuemax={4} aria-valuenow={type.score} aria-label={type.name}>
                    <div className="h-2.5 rounded-full bg-[#C24C19]" style={{ width: `${type.score / 4 * 100}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
        <section className="mt-5 rounded-lg border border-stone-200 bg-stone-50 p-5">
          <h2 className="text-xl font-black text-[#242424]">判定根拠</h2>
          <p className="mt-2 text-sm leading-7 text-[#242424]">以下のテーマの平均スコアをもとに、メインスタイルが判定されています。同点の場合は、診断で定めたタイプ順を使用します。</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {basisThemes.map((theme) => (
              <div key={theme.id} className="rounded-lg bg-white p-4">
                <p className="flex flex-wrap justify-between gap-2 font-bold"><span>{theme.name}</span><span>{theme.score.toFixed(2)} / 4</span></p>
                <div className="mt-2 h-2 rounded-full bg-stone-100" role="meter" aria-valuemin={0} aria-valuemax={4} aria-valuenow={theme.score} aria-label={theme.name}>
                  <div className="h-2 rounded-full bg-[#C24C19]" style={{ width: `${theme.score / 4 * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>
        <section className="mt-6">
          <h2 className="text-xl font-black">タイプの特徴</h2>
          <dl className="mt-4 divide-y divide-stone-200">
            {buchoTextFields.filter(([key]) => key !== "summary").map(([key, label]) => (
              <div key={key} className="py-4">
                <dt className="font-black">{label}</dt>
                <dd className="mt-2 whitespace-pre-wrap text-sm leading-7 text-stone-700">{typeText?.[key] || "説明文は準備中です。"}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="mt-6">
          <h2 className="text-xl font-black">3つの領域スコア</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {result.domainScores.map((domain) => (
              <div key={domain.name} className="rounded-lg bg-[#FFF3EB] p-4">
                <h3 className="font-bold text-[#242424]">{domain.name}</h3>
                <p className="mt-3 text-3xl font-black text-[#C24C19]">{domain.score.toFixed(2)}<span className="ml-2 text-sm text-stone-600">/ 4</span></p>
              </div>
            ))}
          </div>
        </section>
        <section className="mt-6 border-t border-stone-200 pt-6">
          <h2 className="text-xl font-black">レーダーチャート</h2>
          <p className="mt-2 text-sm text-stone-600">12テーマの実スコアを表示しています。</p>
          <BuchoRadar scores={result.themeScores} />
        </section>
        <section className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-lg bg-[#FFF3EB] p-5">
            <h2 className="font-black text-[#242424]">高スコアテーマ</h2>
            <ul className="mt-3 space-y-2">{topThemes.map((theme) => <li key={theme.id} className="font-bold text-[#242424]">{theme.name} <span className="text-sm">{theme.score.toFixed(2)}</span></li>)}</ul>
          </div>
          <div className="rounded-lg bg-amber-50 p-5">
            <h2 className="font-black text-amber-950">いま一番足りない1つ</h2>
            <p className="mt-3 text-xl font-black">{result.lowestTheme.name}</p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-7">{description || "テーマの説明文は準備中です。"}</p>
          </div>
        </section>
        <section className="mt-6">
          <h2 className="text-xl font-black">12テーマ別スコア</h2>
          <table className="mt-4 w-full table-fixed text-sm">
            <caption className="sr-only">12テーマの平均スコア（各4点満点）</caption>
            <thead><tr className="border-b border-stone-200 bg-stone-50"><th scope="col" className="p-3 text-left">テーマ</th><th scope="col" className="w-28 p-3 text-right">スコア / 4</th></tr></thead>
            <tbody>{result.themeScores.map((theme) => (
              <tr key={theme.id} className="border-b border-stone-100">
                <th scope="row" className="p-3 text-left font-medium">{theme.name}</th>
                <td className="p-3 text-right font-bold">{theme.score.toFixed(2)}</td>
              </tr>
            ))}</tbody>
          </table>
        </section>
        <section className="mt-8 border-t border-stone-200 pt-8 text-center">
          <p className="text-lg font-bold leading-9">これは、ご自身が見たご自身の姿です。<br />社長から見ても、部下から見ても、同じでしょうか？</p>
          <a href="https://gap.ceo-sherpa.com" className="mt-6 inline-block font-bold text-[#C24C19] underline underline-offset-4" target="_blank" rel="noopener noreferrer">上司と部下から見た姿を測る：リーダーズGAP</a>
        </section>
      </div>
    </Container>
  );
}
