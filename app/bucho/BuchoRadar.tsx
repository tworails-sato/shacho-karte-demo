"use client";

import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip } from "recharts";

export default function BuchoRadar({ scores }: { scores: { name: string; score: number }[] }) {
  return (
    <div className="h-[360px] w-full min-w-0 sm:h-[440px]" role="img" aria-label="12テーマのスコア。各4点満点。">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={scores} outerRadius="76%" margin={{ top: 36, right: 36, bottom: 36, left: 36 }}>
          <PolarGrid />
          <PolarAngleAxis dataKey="name" tick={{ fontSize: 11, fontWeight: 700, fill: "#242424" }} />
          <PolarRadiusAxis angle={90} domain={[0, 4]} tick={false} axisLine={false} />
          <Radar dataKey="score" name="今回の回答" stroke="#C24C19" fill="#C24C19" fillOpacity={0.3} isAnimationActive={false} />
          <Tooltip formatter={(value: number) => value.toFixed(2)} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
