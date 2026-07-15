"use client";

import * as React from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";

import type { GenderStats } from "@/lib/statistics/aggregate";

interface GenderPieChartProps {
  stats: GenderStats;
}

const COLORS = {
  male: "#2D5016", // 松柏绿
  female: "#8B2500", // 朱红
  other: "#B87333", // 古铜
};

/**
 * 性别比例饼图
 */
export function GenderPieChart({ stats }: GenderPieChartProps) {
  const data = [
    { name: "男", value: stats.male, key: "male" as const },
    { name: "女", value: stats.female, key: "female" as const },
    { name: "其他", value: stats.other, key: "other" as const },
  ].filter((d) => d.value > 0);

  if (data.length === 0) {
    return <EmptyChart text="暂无性别数据" />;
  }

  return (
    <div className="paper-card p-4">
      <h3 className="font-serif text-lg mb-3 text-center">性别比例</h3>
      <ResponsiveContainer width="100%" height={250}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={(entry) => `${entry.name}: ${entry.value}`}
            outerRadius={80}
            fill="#8884d8"
            dataKey="value"
          >
            {data.map((entry) => (
              <Cell key={entry.key} fill={COLORS[entry.key]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: "hsl(var(--popover))",
              border: "1px solid hsl(var(--border))",
              borderRadius: "4px",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
        </PieChart>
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
