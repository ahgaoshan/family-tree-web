"use client";

import * as React from "react";
import { Users, Heart, Star, TrendingUp } from "lucide-react";

import type { PopulationStats } from "@/lib/statistics/aggregate";

interface PopulationOverviewProps {
  stats: PopulationStats;
}

/**
 * 人口概览卡片
 * 展示总人数、在世/去世人数、家族名人、本年新增
 */
export function PopulationOverview({ stats }: PopulationOverviewProps) {
  const cards = [
    {
      label: "家族总人数",
      value: stats.total,
      icon: Users,
      color: "text-primary",
      bg: "bg-primary/5",
    },
    {
      label: "在世成员",
      value: stats.alive,
      icon: Heart,
      color: "text-pine-green",
      bg: "bg-pine-green/5",
    },
    {
      label: "已故先人",
      value: stats.deceased,
      icon: Star,
      color: "text-bronze",
      bg: "bg-bronze/5",
    },
    {
      label: "家族名人",
      value: stats.famous,
      icon: TrendingUp,
      color: "text-gold",
      bg: "bg-gold/5",
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className={`paper-card p-4 flex items-center gap-3 ${card.bg}`}
          >
            <div className={`p-2 rounded-md ${card.bg} ${card.color}`}>
              <Icon className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-bold font-serif">{card.value}</p>
              <p className="text-xs text-muted-foreground">{card.label}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
