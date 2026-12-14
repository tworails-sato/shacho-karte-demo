import {powerDefinitions} from "@/lib/v3/dashboard";
import {themeDefinitions,styleDefinitions} from "@/lib/v3/questions";
import DetailedRadar from "./v3/DetailedRadar";

const values=[[4,3,2,3],[4,3,3,2],[2,2,3,2],[3,2,3,2]];
const sample=powerDefinitions.map((p,i)=>{
  const themes=p.themes.map((id,j)=>({id,name:themeDefinitions.find(t=>t.id===id)!.name,score:values[i][j]}));
  const average=values[i].reduce((a,b)=>a+b,0)/4;
  return {...p,themes,average,coverage:4,rank:(average>=3?"B":average>=2.5?"C":"D") as "B"|"C"|"D"};
});
export default function V3LandingSample({full=false}:{full?:boolean}){
  return <div className="kv-card lp-sample"><div className="kv-card-top"><strong>{full?"診断サマリー":"16テーマのレーダーチャート"}</strong><small className="kv-card-tag">架空の診断例</small></div>
    {full&&<><h3>顧客をつかむ力を、次の商談に引き継ぐ</h3><p>顧客の困りごとを聞き出す力が受注を支えています。一方、受注の理由を他の担当者が説明できるかは、次の成長を考える手がかりです。</p>
    <h4>7つの経営スタイルの傾向</h4><dl className="lp-style-sample">{styleDefinitions.map((s,i)=><div key={s.id}><dt>{s.name.replace("タイプ","")}</dt><dd><meter min={0} max={100} value={[0,70,30,0,0,0,0][i]}/> {[0,70,30,0,0,0,0][i]}</dd></div>)}</dl>
    <h4>会社の4つの経営力</h4><dl className="lp-style-sample">{sample.map(p=><div key={p.id}><dt>{p.name}</dt><dd><b>{p.rank}</b>　{p.average} / 4</dd></div>)}</dl></>}
    <DetailedRadar powers={sample}/>
    {full&&<><h4>経営実学から得られるヒント</h4><p>営業責任者を選ぶなら、本人の受注額だけでなく、その人の助言で別の担当者が商談を前に進められたかを確かめる方法があります。</p></>}
  </div>;
}
