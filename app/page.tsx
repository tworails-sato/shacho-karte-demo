import Image from "next/image";
import Link from "next/link";
import V3LandingSample from "./V3LandingSample";
import CaptureAttribution from "./v3/CaptureAttribution";
import { ArrowRight, Cpu, Handshake, LayoutDashboard, ListChecks, MessagesSquare } from "lucide-react";
import type { Metadata } from "next";

export const dynamic="force-dynamic";
export function generateMetadata():Metadata{
  if(process.env.V3_ENABLED!=="1")return {};
  const title="社長カルテ｜経営の現在地がわかる無料診断";
  const description="38〜40問で、7つの経営スタイルと4つの経営力を可視化。経営実学とAIが回答を横断分析します。登録不要。";
  return {title,description,openGraph:{title,description,images:[]},twitter:{title,description,images:[]}};
}
const v3Features=[
  {number:"01",title:"7つの経営者タイプ",body:"判断や行動の回答から、メインタイプと補足となる傾向を確認できます。"},
  {number:"02",title:"4つの経営力と16テーマ",body:"事業・市場・組織・経営推進の実践状況を、ランクとレーダーチャートで捉えます。"},
  {number:"03",title:"経営実学とAIの横断分析",body:"目標、経営行動、会社の状態を照らし、強み・注意点・盲点を根拠とともに整理します。"},
  {number:"04",title:"無料フィードバック面談",body:"診断結果をもとに、今の経営課題と優先順位を一緒に整理します。"}
];

const knowSectionHtml = "<section class=\"know\" id=\"know\">\n  <div class=\"know-in\">\n    <div class=\"eyebrow\">WHAT YOU GET</div>\n    <h2 class=\"sec-ttl\">社長カルテで、わかること</h2>\n    <p class=\"sec-lead\">経営者が向き合う「カネ・モノ・ヒト」。そのどこに、いま優先して手を打つべきかを整理します。</p>\n\n    <div class=\"kmh\">\n\n      <div class=\"kmh-card\">\n        <div class=\"kmh-top\">\n          <span class=\"kmh-mark\">カネ</span>\n          <span>\n            <span class=\"kmh-en\">SALES</span>\n            <span class=\"kmh-theme\">売上の伸ばし方</span>\n          </span>\n        </div>\n        <div class=\"kmh-body\">\n          <div class=\"kmh-q\">目指す売上に対して、<br>いま一番効くのはどれか。</div>\n          <div class=\"kmh-state\">打ち手は見えている。でも、目標の規模感で考えると優先順位が変わる。</div>\n          <div class=\"kmh-desc\">課題を新しく見つけるのではなく、<b>すでに見えている課題の順番</b>を、約800名の成長企業と比べて示します。</div>\n        </div>\n      </div>\n\n      <div class=\"kmh-card\">\n        <div class=\"kmh-top\">\n          <span class=\"kmh-mark\">モノ</span>\n          <span>\n            <span class=\"kmh-en\">BUSINESS</span>\n            <span class=\"kmh-theme\">事業の広げ方</span>\n          </span>\n        </div>\n        <div class=\"kmh-body\">\n          <div class=\"kmh-q\">次のステージに行くために、<br>何を仕込むか。</div>\n          <div class=\"kmh-state\">広げたい方向は見えている。そこに向けて、今どの順番で仕込むかを整理する。</div>\n          <div class=\"kmh-desc\">拡大の前提が整っているか。<b>どこから着手すれば無理なく広げられるか</b>を、マイルストーンとして整理します。</div>\n        </div>\n      </div>\n\n      <div class=\"kmh-card\">\n        <div class=\"kmh-top\">\n          <span class=\"kmh-mark\">ヒト</span>\n          <span>\n            <span class=\"kmh-en\">ORGANIZATION</span>\n            <span class=\"kmh-theme\">組織と採用</span>\n          </span>\n        </div>\n        <div class=\"kmh-body\">\n          <div class=\"kmh-q\">3年後の組織を、<br>今の体制でつくれるか。</div>\n          <div class=\"kmh-state\">目指す規模に必要な組織像と、今とのギャップを整理する。</div>\n          <div class=\"kmh-desc\">現場との認識のズレは、どこで生まれているか。<b>採用が機能しない要素</b>も含めて可視化します。</div>\n        </div>\n      </div>\n\n    </div>\n\n    <div class=\"know-foot\">\n      課題が見えていない社長は、ほとんどいません。必要なのは、目指す姿から逆算して<br>\n      <b>「今やるべきこと」</b>の優先順位を決めることです。\n    </div>\n\n  </div>\n</section>";

const features = [
  {
    number: "01",
    title: "16テーマで目標との距離を整理",
    body: "収益性・市場・組織・意思決定・経営体制まで、経営の論点を多面的に見える化します。"
  },
  {
    number: "02",
    title: "目標値との違いを確認",
    body: "感覚的な自己評価だけでなく、成長企業の目安と照らして次の論点を捉えられます。"
  },
  {
    number: "03",
    title: "過去受検者との比較",
    body: "近しい経営者との違いから、優先順位を上げて確認したいテーマを見つけます。"
  },
  {
    number: "04",
    title: "対話と支援の入口になる",
    body: "結果を共通言語にして、経営者・幹部・支援者との対話を具体的な次の一手につなげます。"
  }
] as const;

const partnerItems = [
  {
    title: "貴社の名前・専門性で提供できる",
    body: "専門分野に合わせて診断をカスタム・開発できます。"
  },
  {
    title: "「紹介待ち」から、能動的な提案へ",
    body: "社長カルテを活用することで、自社でご提案のきっかけを生み出せます。"
  },
  {
    title: "経営者の「気づき」を引き出す",
    body: "言語化しづらい課題の可視化を通じて、ご支援の質が高まります。"
  }
] as const;

function RadarSample({ dark = false }: { dark?: boolean }) {
  const gridStroke = dark ? "rgba(255,255,255,0.14)" : "#e7edf2";
  const labelFill = dark ? "#9fb2c4" : "#5b6b7a";
  const averageFill = dark ? "rgba(240,166,62,0.15)" : "rgba(240,166,62,0.12)";
  const scoreFill = dark ? "rgba(62,207,158,0.25)" : "rgba(62,207,158,0.2)";

  return (
    <svg viewBox="0 0 320 300" className="radar-svg" aria-label="16テーマのレーダーチャートサンプル" role="img">
      <g transform="translate(160,150)">
        <polygon points="0,-110 78,-78 110,0 78,78 0,110 -78,78 -110,0 -78,-78" fill="none" stroke={gridStroke} strokeWidth="1" />
        <polygon points="0,-73 52,-52 73,0 52,52 0,73 -52,52 -73,0 -52,-52" fill="none" stroke={gridStroke} strokeWidth="1" />
        <polygon points="0,-37 26,-26 37,0 26,26 0,37 -26,26 -37,0 -26,-26" fill="none" stroke={gridStroke} strokeWidth="1" />
        <g stroke={gridStroke} strokeWidth="1">
          <line x1="0" y1="0" x2="0" y2="-110" />
          <line x1="0" y1="0" x2="78" y2="-78" />
          <line x1="0" y1="0" x2="110" y2="0" />
          <line x1="0" y1="0" x2="78" y2="78" />
          <line x1="0" y1="0" x2="0" y2="110" />
          <line x1="0" y1="0" x2="-78" y2="78" />
          <line x1="0" y1="0" x2="-110" y2="0" />
          <line x1="0" y1="0" x2="-78" y2="-78" />
        </g>
        <polygon points="0,-58 40,-40 62,0 44,44 0,55 -46,46 -60,0 -42,-42" fill={averageFill} stroke="#f0a63e" strokeWidth="1.5" strokeDasharray="4 3" />
        <polygon points="0,-88 60,-60 92,0 58,58 0,70 -54,54 -78,0 -50,-50" fill={scoreFill} stroke="#3ecf9e" strokeWidth="2.5" />
        <g fontSize="8" fill={labelFill} textAnchor="middle" fontFamily="Noto Sans JP, sans-serif">
          <text x="0" y="-118">収益性</text>
          <text x="92" y="-84">成長性</text>
          <text x="124" y="3">組織</text>
          <text x="92" y="92">意思決定</text>
          <text x="0" y="126">採用</text>
          <text x="-92" y="92">事業継続</text>
          <text x="-124" y="3">投資</text>
          <text x="-92" y="-84">市場</text>
        </g>
      </g>
    </svg>
  );
}

function PrimaryCta({ children = "無料で診断をはじめる",href }: { children?: string;href:string }) {
  return (
    <Link className="kv-cta" href={href}>
      {children}
    </Link>
  );
}

export default function HomePage() {
  const v3=process.env.V3_ENABLED==="1",start=v3?"/v3/assessment":"/basic-info";
  return (
    <main className="karte-lp">
      {v3&&<CaptureAttribution/>}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Noto+Serif+JP:wght@600;700&family=Noto+Sans+JP:wght@400;500;700&display=swap');

        .karte-lp{
          --navy-top:#0a1622; --navy-mid:#12283d; --navy-btm:#1c3a52;
          --mint:#3ecf9e; --mint-deep:#2bb488;
          --ink:#0d1b2a; --paper:#ffffff; --bg:#f5f8fa; --line:#e7edf2;
          --muted-light:#9fb2c4; --muted:#5b6b7a;
          --high:#3ecf9e; --mid:#f0a63e; --low:#5b8def;
          background:var(--paper);
          color:var(--ink);
          font-family:'Noto Sans JP',sans-serif;
          line-height:1.7;
        }
        .karte-lp *,.karte-lp *::before,.karte-lp *::after{box-sizing:border-box;}
        .karte-lp a{text-decoration:none;color:inherit;}
        .serif{font-family:'Noto Serif JP',serif;}

        .hd{
          position:sticky;top:0;z-index:50;
          background:rgba(255,255,255,0.92);backdrop-filter:blur(10px);
          border-bottom:1px solid var(--line);
        }
        .hd-in{max-width:1140px;margin:0 auto;padding:14px 24px;display:flex;align-items:center;gap:24px;}
        .hd-logo{font-family:'Noto Serif JP',serif;font-weight:700;font-size:1.1rem;color:var(--ink);display:flex;align-items:center;gap:10px;flex-shrink:0;}
        .hd-logo-img{height:40px;width:auto;object-fit:contain;}
        .hd-logo-txt{font-family:'Noto Serif JP',serif;font-weight:700;font-size:1.05rem;color:var(--ink);letter-spacing:0.02em;white-space:nowrap;}
        .hd-nav{display:flex;gap:18px;margin-left:auto;align-items:center;}
        .hd-nav a{font-size:0.82rem;color:var(--muted);font-weight:500;transition:color .15s,background .15s,transform .15s;white-space:nowrap;}
        .hd-nav a:hover{color:var(--ink);}
        .hd-partner{color:var(--mint-deep)!important;font-weight:700!important;}
        .hd-cta{
          background:var(--mint);color:#08312a!important;font-weight:700;font-size:0.86rem;
          padding:10px 22px;border-radius:9px;transition:background .15s,transform .15s;
          display:inline-flex;align-items:center;justify-content:center;
        }
        .hd-cta:hover{background:var(--mint-deep);transform:translateY(-1px);}
        .hd-burger{display:none;flex-direction:column;gap:4px;cursor:pointer;margin-left:auto;}
        .hd-burger span{width:22px;height:2px;background:var(--ink);}
        .hd-cta-m{display:none;}

        .kv{position:relative;background:linear-gradient(160deg,var(--navy-top) 0%,var(--navy-mid) 55%,var(--navy-btm) 100%);padding:72px 24px 84px;overflow:hidden;}
        .kv::before{content:"";position:absolute;inset:0;background:radial-gradient(1200px 420px at 30% -10%,rgba(62,207,158,0.14),transparent 70%);pointer-events:none;}
        .kv-in{position:relative;max-width:1140px;margin:0 auto;display:grid;grid-template-columns:1.15fr 0.85fr;gap:48px;align-items:center;}
        .kv-eyebrow{display:inline-flex;align-items:center;gap:8px;font-size:0.74rem;font-weight:700;letter-spacing:0.14em;color:var(--mint);border:1px solid rgba(62,207,158,0.35);background:rgba(62,207,158,0.08);padding:7px 16px;border-radius:999px;margin-bottom:24px;}
        .kv-eyebrow::before{content:"";width:6px;height:6px;border-radius:50%;background:var(--mint);}
        .kv-title{font-family:'Noto Serif JP',serif;font-size:2.5rem;font-weight:700;line-height:1.55;color:#fff;margin:0 0 18px;word-break:keep-all;}
        .kv-title-line{display:block;white-space:nowrap;}
        .kv-text{min-width:0;}
        #result .result-full-body{grid-template-columns:minmax(0,1fr);}
        .kv-lead-emphasis{color:#fff;font-weight:700;}
        .kv-lead-emphasis strong{color:var(--mint);font-weight:700;}
        .kv-lead-emphasis .kv-lead-key{border-bottom:2px solid var(--mint);}
        .kv-title .u{background:linear-gradient(transparent 64%,rgba(62,207,158,0.35) 64%);padding:0 2px;}
        .kv-lead{font-size:1.125rem;font-weight:400;line-height:1.85;color:var(--muted-light);margin:0 0 30px;word-break:normal;}
        .kv-benefits{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:26px;}
        .kv-benefit{background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);border-radius:12px;padding:16px 14px;}
        .kv-benefit-key{display:inline-block;font-size:0.66rem;font-weight:700;letter-spacing:0.08em;color:#08312a;background:var(--mint);padding:3px 9px;border-radius:5px;margin-bottom:10px;}
        .kv-benefit-h{font-family:'Noto Serif JP',serif;font-size:0.94rem;font-weight:700;color:#fff;margin-bottom:5px;}
        .kv-benefit-p{font-size:0.74rem;line-height:1.65;color:var(--muted-light);}
        .kv-cta{display:inline-flex;align-items:center;gap:10px;background:var(--mint);color:#08312a;font-size:1.04rem;font-weight:700;padding:17px 46px;border-radius:12px;box-shadow:0 10px 26px rgba(62,207,158,0.32);transition:transform .15s,background .15s;}
        .kv-proof-hero{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-bottom:28px;}
        .kv-proof-hero-item{min-width:0;background:var(--paper);border:1px solid var(--line);border-top:3px solid var(--mint);border-radius:8px;padding:20px 10px;text-align:center;display:grid;grid-template-rows:3.5rem 3.2rem 3.6rem;align-items:center;gap:8px;}
        .kv-proof-hero-num{display:block;font-family:'Noto Serif JP',serif;font-size:2.6rem;font-weight:700;color:var(--mint-deep);line-height:1.2;font-variant-numeric:tabular-nums;white-space:nowrap;}
        .kv-proof-hero-num small{font-size:1rem;color:var(--ink);font-weight:700;}
        .kv-proof-hero-lbl{display:block;font-size:0.875rem;color:var(--ink);font-weight:700;line-height:1.6;}
        .kv-proof-hero-context{display:block;font-size:0.75rem;color:var(--muted);line-height:1.6;}
        .kv-proof-hero-context span{display:block;white-space:nowrap;}
        .kv-proof-v3 .kv-proof-hero-item{background:linear-gradient(165deg,#fff,#f0f8f6);border-color:#c9e2dd;border-top-color:var(--mint);box-shadow:0 9px 22px #07192540;grid-template-rows:minmax(2.9rem,auto) minmax(2.9rem,auto) minmax(2.2rem,auto);padding:16px 8px;gap:5px}
        .kv-proof-v3 .kv-proof-hero-num{color:#08776e}
        .kv-proof-v3 .kv-proof-hero-context span{white-space:normal}
        .lp-knowledge .sec-desc{margin-bottom:28px}
        .knowledge-flow{display:grid;grid-template-columns:minmax(0,1fr) 24px minmax(0,1fr) 24px minmax(0,1fr);align-items:center;gap:14px}
        .knowledge-stage{display:flex;min-width:0;min-height:192px;flex-direction:column;align-items:center;justify-content:center;gap:7px;padding:16px 12px;text-align:center;border:1px solid #dbe7e7;border-radius:8px;background:white;color:var(--ink)}
        .knowledge-stage h3{font-weight:700;font-size:.92rem}
        .knowledge-stage p{font-size:.84rem;color:var(--muted)}
        .knowledge-count{font-family:'Noto Serif JP',serif;font-size:2.1rem;font-weight:700;color:#08776e;line-height:1.25}
        .knowledge-layers{display:grid;gap:4px;width:min(100%,165px);padding:0;list-style:none}
        .knowledge-layers li{padding:3px 10px;border:1px solid #b9d9d2;border-radius:4px;background:#e7f5f0;font-size:.85rem;font-weight:700}
        .knowledge-layers li:nth-child(2){margin-inline:8px;background:#cdece1}
        .knowledge-layers li:nth-child(3){margin-inline:16px;background:#aee1d1}
        .knowledge-engine{background:#12283d;border-color:#264458;color:white}
        .knowledge-engine p{color:#d2e2e8}
        .knowledge-engine svg{color:var(--mint)}
        .knowledge-arrow{color:#08776e;justify-self:center}
        .knowledge-foot{margin-top:22px;text-align:center;font-weight:700;color:var(--ink)}
        @media(max-width:680px){.knowledge-flow{grid-template-columns:minmax(0,1fr);gap:7px}.knowledge-stage{min-height:0;padding:12px;gap:5px}.knowledge-arrow{transform:rotate(90deg);height:18px}.knowledge-foot{margin-top:16px}}
        .kv-cta:hover{background:var(--mint-deep);transform:translateY(-2px);}
        .kv-cta::after{content:"→";}
        .kv-note{margin-top:12px;font-size:0.78rem;color:var(--muted-light);}
        .kv-card{background:var(--paper);border-radius:18px;padding:24px;box-shadow:0 20px 50px rgba(0,0,0,0.3);}
        .kv-card-top{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px;gap:12px;}
        .kv-card-ttl{font-size:0.82rem;font-weight:700;color:var(--ink);}
        .kv-card-tag{font-size:0.66rem;color:var(--muted);background:var(--bg);padding:3px 9px;border-radius:5px;white-space:nowrap;}
        .kv-card-sub{font-size:0.7rem;color:var(--muted);margin-bottom:14px;}
        .radar-svg{width:100%;height:auto;display:block;}
        .lp-sample{color:var(--ink);max-width:820px;width:100%;margin:auto}
        .lp-sample svg{width:100%;height:auto;display:block;font-size:11px}
        .lp-sample h3,.lp-sample h4{font-weight:700;margin:1.25rem 0 .5rem}
        .lp-sample h3{font-size:1.35rem}.lp-sample p{color:var(--muted)}
        .lp-style-sample{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:.5rem}
        .lp-style-sample>div{padding:.4rem;border-bottom:1px solid var(--line)}
        .lp-sample .v3-dash-legend{display:flex;justify-content:center;flex-wrap:wrap;gap:.5rem 1rem;font-size:.8rem}
        .lp-sample .v3-dash-legend i{display:inline-block;width:.6rem;height:.6rem;background:var(--dash-accent);margin-right:.3rem}
        .kv-legend{display:flex;gap:14px;margin-top:14px;justify-content:center;font-size:0.68rem;color:var(--muted);flex-wrap:wrap;}
        .kv-legend span{display:flex;align-items:center;gap:5px;}
        .kv-legend i{width:14px;height:3px;border-radius:2px;display:inline-block;}

        .sec{padding:76px 24px;}
        #after-follow{scroll-margin-top:90px;}
        .sec.bg{background:var(--bg);}
        .sec.navy{background:linear-gradient(160deg,var(--navy-top),var(--navy-btm));color:#fff;}
        .sec-in{max-width:1080px;margin:0 auto;}
        .eyebrow{font-size:0.72rem;font-weight:700;letter-spacing:0.16em;color:var(--mint-deep);text-align:center;margin-bottom:12px;}
        .sec.navy .eyebrow{color:var(--mint);}
        .sec-ttl{font-family:'Noto Serif JP',serif;font-size:clamp(1.5rem,3vw,2rem);font-weight:700;text-align:center;line-height:1.5;margin:0 0 14px;word-break:auto-phrase;}
        .sec-desc{text-align:center;color:var(--muted);font-size:0.95rem;max-width:640px;margin:0 auto 48px;word-break:auto-phrase;}
        .sec.navy .sec-desc{color:var(--muted-light);}

        .know{padding:92px 24px;background:var(--paper);}
        .know-in{max-width:1080px;margin:0 auto;}
        .know .eyebrow{
          font-size:0.72rem;font-weight:700;letter-spacing:0.16em;
          color:var(--mint-deep);text-align:center;margin-bottom:14px;
        }
        .know .sec-ttl{
          font-family:'Noto Serif JP',serif;font-size:clamp(1.55rem,3.2vw,2.05rem);
          font-weight:700;text-align:center;line-height:1.55;margin-bottom:16px;
        }
        .know .sec-lead{
          text-align:center;color:var(--muted);font-size:0.96rem;
          max-width:660px;margin:0 auto 58px;line-height:1.95;word-break:auto-phrase;
        }
        .kmh{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;}
        .kmh-card{
          background:var(--paper);border:1px solid var(--line);border-radius:18px;
          padding:0;overflow:hidden;
          transition:transform .2s, box-shadow .2s, border-color .2s;
          display:flex;flex-direction:column;
        }
        .kmh-card:hover{
          transform:translateY(-5px);
          box-shadow:0 20px 46px rgba(20,40,60,0.10);
          border-color:rgba(62,207,158,0.4);
        }
        .kmh-top{
          background:linear-gradient(150deg,var(--navy-mid),var(--navy-btm));
          padding:22px 26px 20px;display:flex;align-items:center;gap:13px;
        }
        .kmh-mark{
          width:42px;height:42px;border-radius:12px;flex-shrink:0;
          background:rgba(62,207,158,0.16);border:1px solid rgba(62,207,158,0.45);
          display:flex;align-items:center;justify-content:center;
          font-family:'Noto Serif JP',serif;font-size:1.02rem;font-weight:700;color:var(--mint);
        }
        .kmh-en{font-size:0.66rem;font-weight:700;letter-spacing:0.13em;color:var(--mint);display:block;}
        .kmh-theme{font-size:1rem;font-weight:700;color:#fff;line-height:1.4;}
        .kmh-body{padding:26px 26px 28px;flex:1;display:flex;flex-direction:column;}
        .kmh-q{
          font-family:'Noto Serif JP',serif;font-size:1.16rem;font-weight:700;
          color:var(--ink);line-height:1.7;margin-bottom:16px;
        }
        .kmh-state{
          background:var(--bg);border-left:3px solid var(--mint);
          border-radius:0 8px 8px 0;padding:11px 15px;margin-bottom:18px;
          font-size:0.84rem;color:var(--muted);line-height:1.75;
        }
        .kmh-desc{font-size:0.88rem;color:var(--ink);line-height:1.9;margin-top:auto;}
        .kmh-desc b{color:var(--mint-deep);font-weight:700;}
        .know-foot{
          margin-top:44px;padding:22px 28px;
          background:var(--bg);border-radius:14px;border:1px solid var(--line);
          text-align:center;font-size:0.92rem;color:var(--ink);line-height:1.9;
        }
        .know-foot b{color:var(--mint-deep);}

        .flow{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;}
        .flow-step{background:var(--paper);border:1px solid var(--line);border-radius:14px;padding:26px 20px;text-align:center;position:relative;}
        .flow-num{font-size:0.68rem;font-weight:700;letter-spacing:0.1em;color:var(--mint-deep);margin-bottom:14px;}
        .flow-ic{width:52px;height:52px;margin:0 auto 16px;border-radius:14px;background:rgba(62,207,158,0.1);display:flex;align-items:center;justify-content:center;}
        .flow-ic svg{width:26px;height:26px;}
        .flow-h{font-size:0.95rem;font-weight:700;color:var(--ink);line-height:1.5;}

        .feat{display:grid;grid-template-columns:1fr 1fr;gap:20px;}
        .feat-card{background:var(--paper);border:1px solid var(--line);border-radius:16px;padding:30px 28px;display:flex;gap:20px;align-items:flex-start;}
        .feat-no{font-family:'Noto Serif JP',serif;font-size:1.6rem;font-weight:700;color:var(--mint);flex-shrink:0;line-height:1;}
        .feat-h{font-size:1.05rem;font-weight:700;margin-bottom:8px;color:var(--ink);}
        .feat-p{font-size:0.86rem;color:var(--muted);line-height:1.8;}

        .result{display:grid;grid-template-columns:1fr 1fr;gap:28px;align-items:center;}
        .result-panel{background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.12);border-radius:18px;padding:28px;}
        .score-row{display:flex;align-items:center;gap:12px;margin-bottom:12px;}
        .score-label{width:120px;font-size:0.82rem;color:#dbe6ef;flex-shrink:0;}
        .score-bar{flex:1;height:9px;background:rgba(255,255,255,0.1);border-radius:5px;overflow:hidden;}
        .score-fill{height:100%;border-radius:5px;}
        .score-val{width:28px;text-align:right;font-weight:700;font-size:0.86rem;}
        .result-lead h3{font-family:'Noto Serif JP',serif;font-size:1.3rem;margin:0 0 14px;line-height:1.5;}
        .result-lead p{color:var(--muted-light);font-size:0.9rem;line-height:1.9;margin:0 0 10px;}
        .result-full{background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.12);border-radius:20px;padding:32px;}
        .result-full-head{display:flex;justify-content:space-between;align-items:center;padding-bottom:20px;margin-bottom:24px;border-bottom:1px solid rgba(255,255,255,0.1);flex-wrap:wrap;gap:12px;}
        .result-full-tag{font-size:0.68rem;color:#08312a;background:var(--mint);padding:3px 10px;border-radius:5px;margin-right:12px;font-weight:700;}
        .result-full-ttl{font-family:'Noto Serif JP',serif;font-size:1.1rem;font-weight:700;color:#fff;}
        .result-full-score{font-size:0.85rem;color:var(--muted-light);}
        .result-full-score b{font-family:'Noto Serif JP',serif;font-size:1.8rem;color:var(--mint);margin:0 4px;}
        .result-full-body{display:grid;grid-template-columns:0.85fr 1.15fr;gap:36px;align-items:center;}
        .result-chart{display:flex;flex-direction:column;align-items:center;}
        .result-legend{display:flex;gap:16px;margin-top:10px;font-size:0.72rem;color:var(--muted-light);}
        .result-legend span{display:flex;align-items:center;gap:6px;}
        .result-legend i{width:16px;height:3px;border-radius:2px;display:inline-block;}
        .result-full-note{margin-top:26px;padding-top:20px;border-top:1px solid rgba(255,255,255,0.1);font-size:0.85rem;color:var(--muted-light);line-height:1.85;}

        .after-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;margin-top:40px;}
        .after-card{
          background:var(--paper);border:1px solid var(--line);border-radius:16px;
          padding:28px 24px;min-height:210px;
          box-shadow:0 10px 30px rgba(20,40,60,0.05);
        }
        .after-num{
          font-family:'Noto Serif JP',serif;font-size:2.2rem;font-weight:700;
          color:var(--mint-deep);line-height:1;margin-bottom:18px;
        }
        .after-h{font-size:1rem;font-weight:700;color:var(--ink);margin-bottom:10px;line-height:1.55;}
        .after-p{font-size:0.86rem;color:var(--muted);line-height:1.9;}
        .karte-lp .service-link{color:var(--ink);text-decoration:underline;text-underline-offset:0.2em;font-weight:700;}
        .follow-up-card .kv-cta{max-width:100%;justify-content:center;padding:17px 24px;}

        .faq{max-width:760px;margin:0 auto;}
        .faq-item{background:var(--paper);border:1px solid var(--line);border-radius:12px;padding:20px 24px;margin-bottom:12px;}
        .faq-q{font-weight:700;font-size:0.95rem;color:var(--ink);display:flex;gap:10px;}
        .faq-q::before{content:"Q";color:var(--mint-deep);font-family:'Noto Serif JP',serif;}
        .faq-a{font-size:0.86rem;color:var(--muted);line-height:1.8;margin-top:10px;padding-left:22px;}

        .partner-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-bottom:28px;}
        .partner-target{text-align:center;color:var(--mint);font-weight:700;font-size:1.05rem;margin-bottom:14px;letter-spacing:0.02em;}
        .partner-card{background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.12);border-radius:16px;padding:28px;}
        .partner-h{font-size:0.98rem;font-weight:700;margin-bottom:8px;color:#fff;}
        .partner-p{font-size:0.82rem;color:var(--muted-light);line-height:1.75;}
        .partner-cta{text-align:center;}

        .final{text-align:center;}
        .final .kv-cta{margin-top:8px;}
        .final .kv-note{color:var(--muted);}
        .foot{background:var(--navy-top);color:var(--muted-light);padding:32px 24px;text-align:center;font-size:0.78rem;}

        @media(max-width:1100px){
          .kv-in{grid-template-columns:1fr;gap:32px;}
        }
        @media(max-width:880px){
          .hd-nav{display:none;}
          .hd-in{gap:12px;}
          .hd-burger{display:flex;margin-left:auto;order:3;}
          .hd-cta-m{display:inline-flex;margin-left:auto;padding:9px 16px;font-size:0.8rem;}
          .hd-logo-img{height:36px;}
          .kv-in{grid-template-columns:1fr;gap:32px;}
          .kv-card{order:2;}
          .kmh{grid-template-columns:1fr;gap:16px;}
          .know{padding:64px 20px;}
          .kmh-body{padding:22px;}
        }
        @media(max-width:760px){
          .flow{grid-template-columns:1fr 1fr;}
          .feat{grid-template-columns:1fr;}
          .result{grid-template-columns:1fr;}
          .result-full{padding:22px 18px;}
          .result-full-body{grid-template-columns:1fr;gap:24px;}
          .result-chart{max-width:320px;margin:0 auto;}
          .after-grid{grid-template-columns:1fr 1fr;}
          .partner-grid{grid-template-columns:1fr;}
        }
        @media(max-width:560px){
          .hd-logo-txt{display:none;}
          .kv-title{font-size:1.375rem;line-height:1.65;}
          .kv-lead{font-size:1rem;}
          .kv-proof-hero{grid-template-columns:repeat(2,minmax(0,1fr));}
          .kv-proof-hero-item:first-child{grid-column:1 / -1;}
          .kv-benefits{grid-template-columns:1fr;}
          .kv-benefit{display:flex;align-items:center;gap:12px;}
          .kv-benefit-key{margin-bottom:0;}
          .kv-benefit-h{margin-bottom:2px;}
          .after-grid{grid-template-columns:1fr;}
          .after-card{min-height:auto;}
        }
        @media(max-width:360px){
          .kv-title{font-size:1.1875rem;}
        }
      `}</style>

      <header className="hd">
        <div className="hd-in">
          <Link className="hd-logo" href="/" aria-label="社長カルテ トップへ">
            <Image className="hd-logo-img" src="/images/shacho-karte-logo.png" alt="社長カルテ" width={810} height={451} priority />
            <span className="hd-logo-txt">{v3?"社長カルテ":"社長カルテ Light"}</span>
          </Link>
          <nav className="hd-nav" aria-label="グローバルメニュー">
            <a href="#flow">アセスメントの流れ</a>
            <a href="#feature">特徴</a>
            <a href="#result">結果イメージ</a>
            <a href="#after-follow">アフターフォロー</a>
            <a href="#partner" className="hd-partner">社長カルテOEM</a>
            <Link href={start} className="hd-cta">診断を始める</Link>
          </nav>
          <Link href={start} className="hd-cta hd-cta-m">診断を始める</Link>
          <div className="hd-burger" aria-label="メニュー">
            <span />
            <span />
            <span />
          </div>
        </div>
      </header>

      <section className="kv">
        <div className="kv-in">
          {v3?<><div className="kv-text">
            <span className="kv-eyebrow">売り上げを上げたい社長へ</span>
            <h1 className="kv-title">今の経営に、<br/><span className="u">何が足りないかがわかる。</span></h1>
            <h2 className="kv-lead"><span className="kv-lead-emphasis"><strong>約800名の経営者</strong>との接点から学んだ<strong className="kv-lead-key">「成長の壁」</strong></span>。その知見と日々の判断を照らし合わせ、次の成長に向けた備えを確かめる無料診断です。</h2>
            <div className="kv-proof-hero kv-proof-v3">
              <div className="kv-proof-hero-item"><span className="kv-proof-hero-num">9<small>割</small></span><span className="kv-proof-hero-lbl">「課題が整理できた」と回答</span><span className="kv-proof-hero-context">※旧版の受検者アンケート<span>（有効回答数 約50名）</span></span></div>
              <div className="kv-proof-hero-item"><span className="kv-proof-hero-num"><small>約</small>800<small>名</small></span><span className="kv-proof-hero-lbl">の経営者から得た知見を体系化</span></div>
              <div className="kv-proof-hero-item"><span className="kv-proof-hero-num"><small>約</small>5<small>分</small></span><span className="kv-proof-hero-lbl">で診断完了</span></div>
            </div>
            <PrimaryCta href={start}/><p className="kv-note">38〜40問 ／ 約5〜10分 ／ 登録不要</p>
          </div><V3LandingSample/></>:<><div className="kv-text">
            <span className="kv-eyebrow">売上を伸ばしたい社長へ</span>
            <h1 className="kv-title">
              <span className="kv-title-line">社長ひとりで伸ばす経営から、</span>
              <span className="kv-title-line"><span className="u">組織で伸ばす経営へ。</span></span>
            </h1>
            <h2 className="kv-lead">
              <span className="kv-lead-emphasis"><strong>800人の社長</strong>が実際にぶつかって乗り越えてきた<strong className="kv-lead-key">「成長の壁」</strong></span>と比較して、次に来る壁や、いまの備えを確かめられる経営診断です。
            </h2>
            <div className="kv-proof-hero">
              <div className="kv-proof-hero-item"><span className="kv-proof-hero-num">9<small>割が</small></span><span className="kv-proof-hero-lbl">「課題が整理できた」<br />と精度に満足</span><span className="kv-proof-hero-context">※受検後アンケート回答者<span>（有効数約50名）</span></span></div>
              <div className="kv-proof-hero-item"><span className="kv-proof-hero-num"><small>約</small>800<small>名</small></span><span className="kv-proof-hero-lbl">の経営者データと比較</span><span className="kv-proof-hero-context" aria-hidden="true" /></div>
              <div className="kv-proof-hero-item"><span className="kv-proof-hero-num">5<small>分</small></span><span className="kv-proof-hero-lbl">で完了・無料</span><span className="kv-proof-hero-context" aria-hidden="true" /></div>
            </div>
            <PrimaryCta href={start}/>
            <p className="kv-note">診断はわずか5分 ／ 登録不要</p>
          </div>

          <div className="kv-card">
            <div className="kv-card-top">
              <span className="kv-card-ttl">16テーマ レーダーチャート</span>
              <span className="kv-card-tag">結果サンプル</span>
            </div>
            <div className="kv-card-sub">あなたのスコアを、成長企業の目安・過去受検者平均と比較</div>
            <RadarSample />
            <div className="kv-legend">
              <span><i style={{ background: "#3ecf9e" }} />社長のスコア</span>
              <span><i style={{ background: "#f0a63e" }} />受検者平均</span>
            </div>
          </div></>}
        </div>
      </section>

      {v3&&<section className="sec bg lp-knowledge"><div className="sec-in">
        <div className="eyebrow">経営実学</div>
        <h2 className="sec-ttl">約800名の経営者から得た知見を、独自の診断エンジンに。</h2>
        <p className="sec-desc">企業を成長させてきた経営者たちは、どのような壁にぶつかり、何を考え、どう乗り越えてきたのか。<br/>その経験から得た経営哲学・経営原則・経営実学を体系化し、独自の診断エンジンに組み込んでいます。</p>
        <figure>
          <div className="knowledge-flow">
            <div className="knowledge-stage"><h3>知見の蓄積</h3><strong className="knowledge-count">約800名</strong><p>の経営者との接点<br/>成功・失敗・試行錯誤の蓄積</p></div>
            <ArrowRight className="knowledge-arrow" size={24} aria-hidden="true"/>
            <div className="knowledge-stage"><h3>経営知見の体系化</h3><ul className="knowledge-layers"><li>経営哲学</li><li>経営原則</li><li>経営実学</li></ul></div>
            <ArrowRight className="knowledge-arrow" size={24} aria-hidden="true"/>
            <div className="knowledge-stage knowledge-engine"><h3>独自の診断エンジン</h3><Cpu size={38} strokeWidth={1.5} aria-hidden="true"/><strong>経営知見 × AI</strong><p>回答に基づく経営分析</p></div>
          </div>
          <figcaption className="knowledge-foot">先人の経営者の知恵をもとに、次の成長に向けて自社に必要なことを読み解きます。</figcaption>
        </figure>
      </div></section>}
      <div dangerouslySetInnerHTML={{ __html: v3?knowSectionHtml.replace("を、約800名の成長企業と比べて示します。","を、回答を横断して整理します。"):knowSectionHtml }} />



      <section className="sec" id="feature">
        <div className="sec-in">
          <div className="eyebrow">FEATURE</div>
          <h2 className="sec-ttl">売上を上げるための「次の一手」がわかる</h2>
          <p className="sec-desc">スコアを並べるだけではなく、経営者が次に整理すべきテーマを見つけるためのアセスメントです。</p>
          <div className="feat">
            {(v3?v3Features:features).map((feature) => (
              <div className="feat-card" key={feature.number}>
                <div className="feat-no">{feature.number}</div>
                <div>
                  <div className="feat-h">{feature.title}</div>
                  <div className="feat-p">{feature.body}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="sec navy" id="result">
        <div className="sec-in">
          <div className="eyebrow">RESULT SAMPLE</div>
          <h2 className="sec-ttl">結果は、次の意思決定のための資料になる</h2>
          <p className="sec-desc">レーダーチャートとスコア表で、強み・差分・優先度を一画面で確認できます。</p>
          {v3?<V3LandingSample full/>:<div className="result-full">
            <div className="result-full-head">
              <div><span className="result-full-tag">結果サンプル</span><span className="result-full-ttl">16テーマ アセスメント結果</span></div>
              <div className="result-full-score">総合スコア <b>107</b><span>/ 192</span></div>
            </div>
            <div className="result-full-body">
              <div className="result-scores">
                <div className="score-row"><span className="score-label">収益性</span><div className="score-bar"><div className="score-fill" style={{ width: "75%", background: "var(--high)" }} /></div><span className="score-val" style={{ color: "var(--high)" }}>9</span></div>
                <div className="score-row"><span className="score-label">成長性</span><div className="score-bar"><div className="score-fill" style={{ width: "58%", background: "var(--mid)" }} /></div><span className="score-val" style={{ color: "var(--mid)" }}>7</span></div>
                <div className="score-row"><span className="score-label">組織機能</span><div className="score-bar"><div className="score-fill" style={{ width: "67%", background: "var(--high)" }} /></div><span className="score-val" style={{ color: "var(--high)" }}>8</span></div>
                <div className="score-row"><span className="score-label">意思決定力</span><div className="score-bar"><div className="score-fill" style={{ width: "67%", background: "var(--high)" }} /></div><span className="score-val" style={{ color: "var(--high)" }}>8</span></div>
                <div className="score-row"><span className="score-label">経営体制構築力</span><div className="score-bar"><div className="score-fill" style={{ width: "42%", background: "var(--low)" }} /></div><span className="score-val" style={{ color: "var(--low)" }}>5</span></div>
                <div className="score-row"><span className="score-label">事業継続性</span><div className="score-bar"><div className="score-fill" style={{ width: "50%", background: "var(--mid)" }} /></div><span className="score-val" style={{ color: "var(--mid)" }}>6</span></div>
                <div className="score-row"><span className="score-label">内部投資</span><div className="score-bar"><div className="score-fill" style={{ width: "42%", background: "var(--low)" }} /></div><span className="score-val" style={{ color: "var(--low)" }}>5</span></div>
                <div className="score-row"><span className="score-label">市場性</span><div className="score-bar"><div className="score-fill" style={{ width: "58%", background: "var(--mid)" }} /></div><span className="score-val" style={{ color: "var(--mid)" }}>7</span></div>
              </div>
            </div>
            <p className="result-full-note">レーダーチャートで、社長のスコア・成長企業の目安・過去受検者平均を重ねて表示。感覚ではなく、相対的な位置づけで経営を捉えられます。<br />社長カルテ Grande では、業種別・規模別・近しい社長タイプとの比較も可能です。</p>
          </div>}
        </div>
      </section>

      <section className="sec bg" id="flow">
        <div className="sec-in">
          <div className="eyebrow">FLOW</div>
          <h2 className="sec-ttl">アセスメントの流れ</h2>
          <p className="sec-desc">スマートフォンからでも、経営の現在地を短時間で整理できます。</p>
          <div className="flow">
            <div className="flow-step"><div className="flow-num">STEP 01</div><div className="flow-ic"><svg viewBox="0 0 24 24" fill="none" stroke="#2bb488" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg></div><div className="flow-h">{v3?"会社情報を入力（任意）":"基本情報を入力"}</div></div>
            <div className="flow-step"><div className="flow-num">STEP 02</div><div className="flow-ic"><svg viewBox="0 0 24 24" fill="none" stroke="#2bb488" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" /><rect x="9" y="3" width="6" height="4" rx="1" /><path d="m9 14 2 2 4-4" /></svg></div><div className="flow-h">{v3?"設問38〜40問に回答":"設問48問に回答"}</div></div>
            <div className="flow-step"><div className="flow-num">STEP 03</div><div className="flow-ic"><svg viewBox="0 0 24 24" fill="none" stroke="#2bb488" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18" /><rect x="7" y="12" width="3" height="5" /><rect x="12" y="8" width="3" height="9" /><rect x="17" y="5" width="3" height="12" /></svg></div><div className="flow-h">結果画面で強み・課題を確認</div></div>
            <div className="flow-step">
              <div className="flow-num">STEP 04</div>
              <div className="flow-ic"><svg viewBox="0 0 24 24" fill="none" stroke="#2bb488" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z" /><path d="M8 9h8" /><path d="M8 13h5" /></svg></div>
              <div className="flow-h">{v3?"結果から無料フィードバック面談を申し込む":"個別解説（30分・無料）を申し込む"}</div>
              {!v3&&<a className="service-link mt-3 inline-block text-sm" href="https://www.t-rails.com/contact?type=karte" target="_blank" rel="noopener">申し込みはこちら</a>}
            </div>
          </div>
        </div>
      </section>

      {v3&&<section className="sec" id="feedback"><div className="sec-in"><div className="eyebrow">FEEDBACK</div><h2 className="sec-ttl">この結果を、次の判断につなげる。</h2><p className="sec-desc">社長カルテの開発者が直接、結果の読みどころと自社で先に確かめたいことを一緒に整理します。無料・約30分。ご希望の方は診断結果からお申し込みください。</p></div></section>}
      <section className="sec bg" id="after-follow">
        <div className="sec-in">
          <div className="eyebrow">AFTER FOLLOW</div>
          <h2 className="sec-ttl">大切なのは、受けた後の実行です</h2>
          <p className="sec-desc">課題は分かっている。なのに、動けない。それは、やる気や能力のせいではありません。</p>
          <div className="after-grid">
            <div className="after-card">
              <div className="after-num">01</div>
              <h3 className="after-h">急ぎの仕事が、毎回割り込む</h3>
              <p className="after-p">目の前の売上、お客様の対応、社員からの相談。大事だけれど急がないことは、いつも後ろに回ります。</p>
            </div>
            <div className="after-card">
              <div className="after-num">02</div>
              <h3 className="after-h">社長に「どうなった？」と聞く人がいない</h3>
              <p className="after-p">社員には上司がいます。でも、社長が決めたことの期日を確かめる人は、社内にいません。</p>
            </div>
            <div className="after-card">
              <div className="after-num">03</div>
              <h3 className="after-h">一人で決めたことは、一人でやめられる</h3>
              <p className="after-p">誰とも約束していないから、後回しにしても誰も困らない。気づけば半年がたっています。</p>
            </div>
          </div>
          <p className="mt-8 text-center font-bold">足りないのは、<span className="text-[var(--mint-deep)]">約束する相手</span>です。</p>
        </div>
      </section>

      <section className="sec bg">
        <div className="sec-in">
          <div>
            <div className="eyebrow">FOLLOW-UP</div>
            <h2 className="sec-ttl">決めた施策を、次の一歩につなげる</h2>
            <p className="sec-desc">診断・面談のあとも継続して相談したい方には、課題や体制に合わせて個別にご案内します。</p>
            <div className="grid gap-4 sm:grid-cols-2">
              {([
                [ListChecks,"重要な経営課題を後回しにしない","急ぎの仕事に追われる前に、今月取り組む課題と優先順位を整理します。"],
                [LayoutDashboard,"決めた施策の進捗を確かめる","何を・いつまでに進めると決めたかを振り返り、止まっている理由を確認します。"],
                [MessagesSquare,"経営判断の壁打ちができる","迷っている選択肢を並べ、何を確かめれば判断できるかを一緒に整理します。"],
                [Handshake,"必要に応じて外部の専門家と連携","社内だけでは解きにくい課題には、適した専門家との連携をご相談いただけます。"],
              ] as const).map(([Icon,title,body])=><article className="after-card" key={title}><Icon size={24} aria-hidden="true" className="mb-3 text-[var(--mint-deep)]"/><h3 className="after-h">{title}</h3><p className="after-p">{body}</p></article>)}
            </div>
            <figure className="mx-auto mt-8 max-w-[860px]">
              <figcaption className="mb-3 text-sm">進捗を振り返る画面のイメージ（架空の例）</figcaption>
              <iframe className="block h-[360px] w-full rounded-lg border border-[var(--line)] bg-white sm:h-[460px]" src="/dashboard-sample.html" title="進捗ダッシュボードの見本" loading="lazy" sandbox=""/>
              <a className="service-link mt-3 inline-block text-sm" href="/dashboard-sample.html" target="_blank" rel="noopener">画面の見本を別タブで見る ↗</a>
            </figure>
            <div className="mt-8 text-center">
              <PrimaryCta href={start}>まず無料診断を受ける</PrimaryCta>
              <p className="mt-4 text-sm">
                <a className="service-link" href="https://www.t-rails.com/contact?type=karte" target="_blank" rel="noopener">診断を受けたことがある方は、こちらからご相談ください →</a>
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="sec bg" id="faq">
        <div className="sec-in">
          <div className="eyebrow">FAQ</div>
          <h2 className="sec-ttl">よくある質問</h2>
          <div className="faq">
            <div className="faq-item"><div className="faq-q">できていないことを、ダメ出しされるのですか？</div><div className="faq-a">いいえ。社長カルテは、スコアの良し悪しを評価するものではありません。あくまで「いま優先すべきテーマ」を相対的に明らかにするための診断です。スコアは、伸びしろの発見にすぎません。</div></div>
            {v3?<div className="faq-item"><div className="faq-q">スコアは他の受検者との比較ですか？</div><div className="faq-a">いいえ。スコアは自己回答に基づく実践段階です。他の受検者の平均や順位は表示しません。</div></div>:<div className="faq-item"><div className="faq-q">相対比較とは、何との比較ですか？どこまで信用できますか？</div><div className="faq-a">社長カルテが有する過去の診断者データ（業種・規模別）との比較です。診断や設問ロジックには、およそ800名分の成長企業の経営者の声を採用・体系化しております。</div></div>}
            <div className="faq-item"><div className="faq-q">本当に無料ですか？</div><div className="faq-a">WEB診断は完全無料・登録不要です。より深く、詳細な分析をする場合には、別途「社長カルテ詳細版」がございます。</div></div>
            <div className="faq-item"><div className="faq-q">社長以外でも受検は可能ですか？</div><div className="faq-a">可能です。ただし経営者専用の設問が中心となりますので、精度の高い結果をお返しするのが難しい場合がございます。</div></div>
            <div className="faq-item"><div className="faq-q">忙しくて時間がとれないのですが、どれくらいかかりますか？</div><div className="faq-a">{v3?"38〜40問の選択式で、所要時間は約5〜10分です。回答は同じブラウザから再開できます。":"診断自体は選択式のため、5分程度で完了します。また、途中保存も可能です。"}</div></div>
            <div className="faq-item"><div className="faq-q">自分の顧客や知り合いに紹介したいのですが、大丈夫ですか？</div><div className="faq-a">はい、可能です。ご自身のビジネスに活用したいという場合は、<a href="#partner" style={{ color: "var(--mint-deep)", fontWeight: 700 }}>社長カルテ Partners</a> もあわせてご覧ください。</div></div>
            <div className="faq-item"><div className="faq-q">面談後も相談できますか？</div><div className="faq-a">はい。継続的なフォローをご希望の方には個別にご案内します。</div></div>
            {v3&&<div className="faq-item"><div className="faq-q">生成AIにどんな情報を送りますか？</div><div className="faq-a">OpenAI APIに回答・任意の会社属性・診断根拠を送ります。会社名・氏名・メールアドレスは送りません。APIではデータ共有を選択しない限り、回答はモデル学習に使われません。<Link className="service-link" href="/v3/privacy">診断データの取り扱い</Link></div></div>}
          </div>
        </div>
      </section>

      <section className="sec navy" id="partner">
        <div className="sec-in">
          <div className="eyebrow">FOR PARTNERS</div>
          <p className="partner-target">経営者メディア・コミュニティ運営、BtoBサービス、コンサル・士業の方へ。</p>
          <h2 className="sec-ttl">社長カルテを、貴社のサービスに。</h2>
          <div className="partner-grid">
            {partnerItems.map((item) => (
              <div className="partner-card" key={item.title}>
                <div className="partner-h">{item.title}</div>
                <div className="partner-p">{item.body}</div>
              </div>
            ))}
          </div>
          <div className="partner-cta">
            <Link href="/partners.html" className="kv-cta">社長カルテOEMの詳細をみる</Link>
          </div>
        </div>
      </section>

      <section className="sec final">
        <div className="sec-in">
          <div className="eyebrow">START ASSESSMENT</div>
          <h2 className="sec-ttl">{v3?"経営の現在地を整理しましょう":"まず5分、経営の現在地を整理しましょう"}</h2>
          <p className="sec-desc">迷っている論点が、受けてみると驚くほど整理されます。支援先へ案内する前の確認用としてもどうぞ。</p>
          <PrimaryCta href={start}/>
          <p className="kv-note">{v3?"約5〜10分 ／ 登録不要":"診断はわずか5分 ／ 登録不要"}</p>
          {v3&&<Link className="kv-note" href="/v3/privacy">診断データの取り扱い</Link>}
        </div>
      </section>

      <footer className="foot">© Two rails ／ {v3?"社長カルテ":"社長カルテ Light"}</footer>
    </main>
  );
}
