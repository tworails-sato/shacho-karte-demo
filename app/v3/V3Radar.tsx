"use client";
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer } from "recharts";
import type { LegacyReport } from "@/lib/v3/ai-provider";
export default function V3Radar({themes}:{themes:LegacyReport["themes"]}) {
  const complete=themes.every(t=>t.score!==null && t.unknown===0 && t.notApplicable===0 && t.noOpportunity===0 && t.missing===0);
  const data=themes.map(t=>({...t,plot:t.score}));
  return <><div className="v3-chart"><ResponsiveContainer width="100%" height="100%"><RadarChart data={data} outerRadius="63%" margin={{left:30,right:30,top:20,bottom:20}}>
    <PolarGrid/><PolarAngleAxis dataKey="name" tick={{fontSize:11,fill:"#334155"}}/><PolarRadiusAxis domain={[0,4]} tickCount={5} tick={false} axisLine={false}/>
    <Radar dataKey="plot" stroke={complete?"#0f766e":"none"} fill={complete?"#3ecf9e":"none"} fillOpacity={0.22} isAnimationActive={false}
      dot={(props:{cx?:number;cy?:number;index?:number})=>{const index=props.index??-1;return data[index]?.score!=null?<circle key={index} cx={props.cx} cy={props.cy} r={4} fill="#0f766e"/>:<g key={index}/>;}}/>
  </RadarChart></ResponsiveContainer></div></>;
}
