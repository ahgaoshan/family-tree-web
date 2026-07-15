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
} from "recharts";

import type { AgeDistributionItem } from "@/lib/statistics/aggregate";

interface AgeDistributionProps {
  data: AgeDistributionItem[];
}

/**
 * 年龄分布柱状图（在世成员）
 */
export function AgeDistribution({ data }: AgeDistributionProps) {
  const hasData = data.some((d) => d.count > 0);

  if (!hasData) {
    return <EmptyChart text="暂无在世成员年龄数据" />;
  }

  return (
    <div className="paper-card p-4">
      <h3 className="font-serif text-lg mb-3 text-center">在世成员年龄分布</h3>
      <ResponsiveContainer width="100%" height={250}>
        <BarChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis
            dataKey="range"
            stroke="hsl(var(--muted-foreground))"
            fontSize={10}
            angle={-30}
            textAnchor="end"
            height={60}
          />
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
          <Bar dataKey="count" fill="#B87333" name="人数" radius={[4, 4, 0, 0]} />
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
