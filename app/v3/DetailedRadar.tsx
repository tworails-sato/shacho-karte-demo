import type {DashboardDisplay} from "@/lib/v3/dashboard-report";
import type {CSSProperties} from "react";
const accent=(color:string)=>({"--dash-accent":color}) as CSSProperties;
const score=(value:number)=>String(Math.round(value*100)/100);
export default function DetailedRadar({powers}:{powers:DashboardDisplay["powers"]}){
  const themes=powers.flatMap(p=>p.themes.map(t=>({...t,color:p.color})));
  const point=(i:number,r:number)=>{
    const angle=Math.PI*i/8-Math.PI/2;
    return [260+Math.cos(angle)*r,176+Math.sin(angle)*r];
  };
  const shape=(r:number)=>themes.map((_,i)=>point(i,r).join(",")).join(" ");
  return <figure className="v3-dash-radar">
    <svg viewBox="0 0 520 352" role="img" aria-label="4カテゴリー別・16テーマのレーダーチャート">
      <title>16テーマのレーダーチャート</title>
      {[1,2,3,4].map(n=><polygon key={n} points={shape(n*29)} fill="none" stroke="#cbd9e1"/>)}
      {themes.map((t,i)=>{
        const [x,y]=point(i,116),[tx,ty]=point(i,129);
        const lines=t.name.endsWith("エンゲージメント")?[t.name.slice(0,-8),"エンゲージメント"]:
          t.id==="investment"?["組織力強化","への投資"]:[t.name];
        return <g key={t.id}><line x1={260} y1={176} x2={x} y2={y} stroke={t.color} strokeOpacity=".34"/>
          <text x={tx} y={ty+(lines.length===1?5:0)} textAnchor={Math.abs(tx-260)<8?"middle":tx<260?"end":"start"} fill={t.color}>
            {lines.map((line,j)=><tspan key={j} x={tx} dy={j?16:0}>{line}</tspan>)}</text></g>;
      })}
      {themes.every(t=>t.score!==null)&&<polygon points={themes.map((t,i)=>point(i,t.score!*29).join(",")).join(" ")} fill="#bcdfd8" fillOpacity=".65" stroke="#16786d" strokeWidth="2.5"/>}
      {themes.map((t,i)=>{
        if(t.score===null)return null;
        const next=themes[(i+1)%16], [x,y]=point(i,t.score*29), [nx,ny]=point(i+1,(next.score??0)*29);
        return <g key={t.id}>{next.score!==null&&<line x1={x} y1={y} x2={nx} y2={ny} stroke={t.color} strokeWidth="2.5"/>}
          <circle cx={x} cy={y} r={4} fill={t.color}><title>{`${t.name}：${score(t.score)} / 4`}</title></circle></g>;
      })}
    </svg>
    <figcaption><ul className="v3-dash-legend">{powers.map(p=><li key={p.id} style={accent(p.color)}><i/>{p.name}</li>)}</ul></figcaption>
  </figure>;
}
