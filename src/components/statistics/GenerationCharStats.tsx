"use client";

import * as React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

import type { GenerationCharStat } from "@/lib/statistics/aggregate";

interface GenerationCharStatsProps {
  data: GenerationCharStat[];
}

const CHAR_COLORS = [
  "#8B2500", // 朱红
  "#2D5016", // 松柏绿
  "#B87333", // 古铜
  "#D4AF37", // 金色
  "#1A1A2E", // 墨黑
];

/**
 * 字辈频率统计（横向柱状图）
 */
export function GenerationCharStats({ data }: GenerationCharStatsProps) {
  if (data.length === 0) {
    return <EmptyChart text="暂无字辈数据" />;
  }

  return (
    <div className="paper-card p-4">
      <h3 className="font-serif text-lg mb-3 text-center">字辈频率统计</h3>
      <ResponsiveContainer width="100%" height={Math.max(250, data.length * 40)}>
        <BarChart
          layout="vertical"
          data={data}
          margin={{ top: 5, right: 20, bottom: 5, left: 20 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis
            type="number"
            stroke="hsl(var(--muted-foreground))"
            fontSize={12}
            allowDecimals={false}
          />
          <YAxis
            type="category"
            dataKey="char"
            stroke="hsl(var(--muted-foreground))"
            fontSize={14}
            width={40}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "hsl(var(--popover))",
              border: "1px solid hsl(var(--border))",
              borderRadius: "4px",
              fontSize: "12px",
            }}
            formatter={(value: number) => [`${value} 人`, "人数"]}
          />
          <Bar dataKey="count" name="人数" radius={[0, 4, 4, 0]}>
            {data.map((_, idx) => (
              <Cell key={idx} fill={CHAR_COLORS[idx % CHAR_COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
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
