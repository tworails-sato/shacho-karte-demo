import Link from "next/link";
import { ClipboardList, ChartNoAxesCombined, MessagesSquare } from "lucide-react";
import { buchoDomains, buchoThemes } from "@/lib/bucho/diagnosis";
import BuchoRadar from "./BuchoRadar";

export default function BuchoLandingPage() {
  const sampleScores = buchoThemes.map((theme, index) => ({
    name: theme.name, score: [2, 3.33, 2.67, 3, 2.33, 3.67, 3, 2.67, 2, 3.33, 2.33, 3][index]
  }));
  const startUrl = process.env.NODE_ENV === "development" ? "/bucho/mock" : "/bucho/assessment";
  const steps = [
    { title: "設問36問に回答", Icon: ClipboardList },
    { title: "結果画面で強み・テーマを確認", Icon: ChartNoAxesCombined },
    { title: "次に確認したいテーマを整理", Icon: MessagesSquare }
  ];
  return (
    <main>
      <section className="kv">
        <div className="kv-in">
          <div className="kv-text">
            <span className="kv-eyebrow">部長・部門責任者の方へ</span>
            <h1 className="kv-title">
              <span className="kv-title-line">部長としての現在地を、</span>
              <span className="kv-title-line"><span className="u">12のテーマで見える化。</span></span>
            </h1>
            <h2 className="kv-lead"><span className="kv-lead-emphasis">事業を動かす力、人を動かす力、経営とつながる力。</span>36問の回答から、マネジメントの傾向と、次に確認したいテーマを整理します。</h2>
            <div className="kv-proof-hero">
              <div className="kv-proof-hero-item"><span className="kv-proof-hero-num">36<small>問</small></span><span className="kv-proof-hero-lbl">4段階で回答</span><span className="kv-proof-hero-context">日々の仕事を振り返る</span></div>
              <div className="kv-proof-hero-item"><span className="kv-proof-hero-num">12<small>テーマ</small></span><span className="kv-proof-hero-lbl">3つの領域で整理</span><span className="kv-proof-hero-context">部長としての現在地を可視化</span></div>
              <div className="kv-proof-hero-item"><span className="kv-proof-hero-num">6<small>タイプ</small></span><span className="kv-proof-hero-lbl">マネジメントの傾向</span><span className="kv-proof-hero-context">強みと伸びしろを確認</span></div>
            </div>
            <Link href={startUrl} className="kv-cta">部長カルテをはじめる</Link>
            <p className="kv-note">社長カルテシリーズ ／ 部長・部門責任者向け</p>
            {process.env.NODE_ENV === "development" && <Link href="/bucho/mock/result" className="mt-3 inline-block text-sm underline" style={{ color: "var(--mint)" }}>モックの結果を先に見る →</Link>}
          </div>
          <div className="kv-card">
            <div className="kv-card-top"><span className="kv-card-ttl">12テーマ レーダーチャート</span><span className="kv-card-tag">結果サンプル</span></div>
            <div className="kv-card-sub">本人の回答をもとに、各テーマを4点満点で表示</div>
            <BuchoRadar scores={sampleScores} />
            <div className="kv-legend"><span><i style={{ background: "#C24C19" }} />部長のスコア（サンプル）</span></div>
          </div>
        </div>
      </section>
      <section className="sec bg" id="flow">
        <div className="sec-in">
          <div className="eyebrow">FLOW</div>
          <h2 className="sec-ttl">アセスメントの流れ</h2>
          <p className="sec-desc">スマートフォンからでも、部長としての現在地を整理できます。</p>
          <div className="flow bucho-flow">
            {steps.map(({ title, Icon }, index) => (
              <div className="flow-step" key={title}>
                <div className="flow-num">STEP 0{index + 1}</div>
                <div className="flow-ic"><Icon strokeWidth={1.6} color="#C24C19" aria-hidden="true" /></div>
                <div className="flow-h">{title}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="sec" id="feature">
        <div className="sec-in">
          <div className="eyebrow">FEATURE</div>
          <h2 className="sec-ttl">部長の仕事を、3つの観点から振り返る</h2>
          <p className="sec-desc">スコアとタイプから、次の対話で確認したいテーマを見つけるためのアセスメントです。</p>
          <div className="feat">
            {buchoDomains.map((domain, index) => (
              <div className="feat-card" key={domain.name}>
                <div className="feat-no">0{index + 1}</div>
                <div><div className="feat-h">{domain.name}</div><div className="feat-p">{domain.themes.map((id) => buchoThemes.find((theme) => theme.id === id)!.name).join("／")}</div></div>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="sec navy" id="result">
        <div className="sec-in">
          <div className="eyebrow">RESULT SAMPLE</div>
          <h2 className="sec-ttl">結果は、次の対話のための資料になる</h2>
          <p className="sec-desc">領域スコア・マネジメントタイプ・12テーマの結果を確認できます。</p>
          <div className="result-full">
            <div className="result-full-head">
              <div><span className="result-full-tag">結果サンプル</span><span className="result-full-ttl">部長カルテ フィードバックレポート</span></div>
            </div>
            <div className="result-scores mt-6">
              {sampleScores.map((theme) => (
                <div className="score-row" key={theme.name}>
                  <span className="score-label">{theme.name}</span>
                  <div className="score-bar"><div className="score-fill" style={{ width: `${theme.score / 4 * 100}%`, background: "var(--mint)" }} /></div>
                  <span className="score-val">{theme.score.toFixed(2)}</span>
                </div>
              ))}
            </div>
            <p className="result-full-note">サマリ、現在のマネジメントスタイル、6タイプスコアと判定根拠を、社長カルテシリーズ共通のレポート形式で整理します。</p>
          </div>
        </div>
      </section>
      <section className="sec final">
        <div className="sec-in">
          <div className="eyebrow">START ASSESSMENT</div>
          <h2 className="sec-ttl">まずは、ご自身から見た現在地を。</h2>
          <p className="sec-desc">日々の仕事を振り返り、次に確認したいテーマを整理しましょう。</p>
          <Link href={startUrl} className="kv-cta">部長カルテをはじめる</Link>
          <p className="kv-note">36問 ／ 4段階で回答</p>
        </div>
      </section>
    </main>
  );
}
