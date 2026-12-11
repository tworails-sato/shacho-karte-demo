import revision from "./revision-questions.json";
export const V3_VERSION = "light_v3_practice_7";
export type Option = { value: string; label: string };
export type Question = { id: string; text: string; options: Option[]; multiple?: boolean; max?: number; exclusive?: string };

export const styleDefinitions = [
  { id: "strategy", name: "戦略設計タイプ", copy: "方向性と戦略から成長を考える", icon: "Compass", description: "進む方向や戦略を整理することを重視する経営スタイルです。" },
  { id: "sales", name: "営業牽引タイプ", copy: "顧客との接点から成長をつくる", icon: "Handshake", description: "顧客獲得や関係構築を重視する経営スタイルです。" },
  { id: "value", name: "価値創造タイプ", copy: "商品やサービスの価値を磨く", icon: "Gem", description: "商品価値や独自性を高めることを重視する経営スタイルです。" },
  { id: "execution", name: "実行推進タイプ", copy: "現場の問題を解き実行につなげる", icon: "Wrench", description: "目の前の問題の解決と実行を重視する経営スタイルです。" },
  { id: "people", name: "組織構築タイプ", copy: "人の成長を組織の力につなげる", icon: "Users", description: "人材育成や組織づくりを重視する経営スタイルです。" },
  { id: "numbers", name: "収益管理タイプ", copy: "数値から収益と判断を考える", icon: "ChartNoAxesCombined", description: "数値分析や収益改善を重視する経営スタイルです。" },
  { id: "venture", name: "事業開拓タイプ", copy: "新しい事業と市場に機会を探す", icon: "Telescope", description: "新規事業や新しい市場の開拓を重視する経営スタイルです。" }
] as const;

const exceptions: Record<string,string[]> = {
  q26:["最近投資をしていない"], q28:["最近、社長が不在になる機会がない"],
  q36:["この1年間は必要がなく、新しい商品やサービスを検討していない"]
};
export const stateOptions: Option[] = [
  {value:"unknown",label:"まだ分からない"}, {value:"na",label:"自社には該当しない"}
];
// Non-scored answers store the meaning, not the display order.
export const semanticOptions = (labels:string[]):Option[] => labels.map(label=>({value:label,label}));
export const V3_EXPANDED_QUESTIONS = ["q12", "q13", "q17", "q18", "q19"];
const revised = revision.common.map(({id,text,labels}):Question => {
  const n=Number(id.slice(1));
  const options=n>=20 ? [...labels.map((label,index)=>({value:String(index+1),label})),
    ...(exceptions[id]||[]).map(label=>({value:"no-opportunity",label})), ...stateOptions] : semanticOptions(labels);
  const selection = n===2||n===3 ? {multiple:true,max:3,exclusive:"特になし"}
    : n===6 ? {multiple:true,exclusive:"いずれも該当しない"}
    : V3_EXPANDED_QUESTIONS.includes(id) ? {multiple:true,max:3,exclusive:n===17||n===18?undefined:labels.at(-1)}
    : {};
  return {id,text,options,...selection};
});
export const contextQuestions=revised.slice(0,6);
export const typeQuestions=revised.slice(6,9);
export const behaviorQuestions=revised.slice(9,19);
export const stateQuestions=revised.slice(19);
export const commonQuestions = [...contextQuestions, ...typeQuestions, ...behaviorQuestions, ...stateQuestions];
export const sections = [
  { title: "経営の現在地", questions: contextQuestions }, { title: "成長への向き合い方", questions: typeQuestions },
  { title: "経営での行動", questions: behaviorQuestions }, { title: "会社の経営状態", questions: stateQuestions }
];
export const themeDefinitions = [
  { id: "profitability", name: "収益性", questions: ["q20", "q21"] },
  { id: "market", name: "市場成長性", questions: ["q22"] },
  { id: "scale", name: "拡張性", questions: ["q23"] },
  { id: "advantage", name: "優位性・強み", questions: ["q24", "q37"] },
  { id: "risk", name: "事業リスク把握", questions: ["q25"] },
  { id: "investment", name: "組織力強化への投資", questions: ["q26"] },
  { id: "function", name: "組織の機能性", questions: ["q27"] },
  { id: "continuity", name: "事業継続性", questions: ["q28"] },
  { id: "social", name: "社会貢献性", questions: ["q29"] },
  { id: "branding", name: "ブランディング", questions: ["q30"] },
  { id: "internal", name: "社内エンゲージメント", questions: ["q31"] },
  { id: "customer", name: "顧客エンゲージメント", questions: ["q32"] },
  { id: "organization", name: "組織構築力", questions: ["q33"] },
  { id: "management", name: "経営体制構築力", questions: ["q34", "q38"] },
  { id: "decision", name: "意思決定力", questions: ["q35"] },
  { id: "venture", name: "事業創出力", questions: ["q36"] }
];
export const attributeOptions = {
  employees: ["社員なし", "1〜5名", "6〜10名", "11〜20名", "21〜30名", "31〜50名", "51名以上"],
  revenue: ["3,000万円未満", "3,000万円〜1億円未満", "1〜2億円未満", "2〜5億円未満", "5〜10億円未満", "10億円以上"],
  years: ["1年未満", "1〜3年", "4〜7年", "8〜15年", "16年以上"]
};
export type Attributes = { employees: string; revenue: string; years: string };
export type Answers = Record<string, string | string[]>;
export function answerLabel(id: string, value: string | string[] | undefined, extras: Question[] = []): string {
  const q = [...commonQuestions, ...extras].find(q => q.id === id);
  return (Array.isArray(value) ? value : value ? [value] : []).map(v => q?.options.find(o => o.value === v)?.label || "未確認").join("／") || "未回答";
}
