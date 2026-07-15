"use client";

import * as React from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import type { GenerationTrendItem } from "@/lib/statistics/aggregate";

interface GenerationTrendProps {
  data: GenerationTrendItem[];
}

/**
 * 世代增长趋势折线图
 */
export function GenerationTrend({ data }: GenerationTrendProps) {
  if (data.length === 0) {
    return <EmptyChart text="暂无世代数据" />;
  }

  return (
    <div className="paper-card p-4">
      <h3 className="font-serif text-lg mb-3 text-center">各世代人数趋势</h3>
      <ResponsiveContainer width="100%" height={250}>
        <LineChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="generationLabel" stroke="hsl(var(--muted-foreground))" fontSize={12} />
          <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} allowDecimals={false} />
          <Tooltip
            contentStyle={{
              backgroundColor: "hsl(var(--popover))",
              border: "1px solid hsl(var(--border))",
              borderRadius: "4px",
              fontSize: "12px",
            }}
            formatter={(value: number) => [`${value} 人`, "人数"]}
          />
          <Line
            type="monotone"
            dataKey="count"
            stroke="#2D5016"
            strokeWidth={2}
            dot={{ fill: "#2D5016", r: 4 }}
            activeDot={{ r: 6 }}
            name="人数"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function EmptyChart({ text }: { text: string }) {
  return (
    <div className="paper-card p-4 h-[300px] flex items-center justify-center">
      <p className="text-muted-foreground text-sm">{text}</p>
    </div>
  );
}
