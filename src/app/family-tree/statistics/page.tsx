"use client";

import * as React from "react";
import { BarChart3 } from "lucide-react";

import { PopulationOverview } from "@/components/statistics/PopulationOverview";
import { GenderPieChart } from "@/components/statistics/GenderPieChart";
import { GenerationTrend } from "@/components/statistics/GenerationTrend";
import { AgeDistribution } from "@/components/statistics/AgeDistribution";
import { GenerationCharStats } from "@/components/statistics/GenerationCharStats";
import { useFamily } from "@/app/family-tree/family-context";
import { listMembers } from "@/lib/supabase/queries";
import {
  computePopulationStats,
  computeGenderStats,
  computeGenerationTrend,
  computeAgeDistribution,
  computeGenerationCharStats,
} from "@/lib/statistics/aggregate";
import type { Database } from "@/types/database";

type MemberRow = Database["public"]["Tables"]["members"]["Row"];

export default function StatisticsPage() {
  const { family } = useFamily();

  const [members, setMembers] = React.useState<MemberRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!family) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const result = await listMembers(family.id, { pageSize: 1000 });
        if (cancelled) return;
        setMembers(result.data);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "加载统计数据失败");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [family]);

  // 计算各项统计
  const populationStats = React.useMemo(
    () => computePopulationStats(members),
    [members]
  );
  const genderStats = React.useMemo(
    () => computeGenderStats(members),
    [members]
  );
  const generationTrend = React.useMemo(
    () => computeGenerationTrend(members),
    [members]
  );
  const ageDistribution = React.useMemo(
    () => computeAgeDistribution(members),
    [members]
  );
  const generationCharStats = React.useMemo(
    () => computeGenerationCharStats(members),
    [members]
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-center space-y-3">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground font-serif">
            正在统计家族数据...
          </p>
        </div>
      </div>
    );
  }

  if (!family) {
    return (
      <div className="mx-auto max-w-2xl py-16">
        <div className="paper-card p-8 text-center space-y-4">
          <BarChart3 className="h-12 w-12 mx-auto text-muted-foreground opacity-50" />
          <h2 className="font-serif text-2xl text-primary">家族未加载</h2>
          <p className="text-muted-foreground text-sm">
            请先登录并配置家族信息后再查看统计数据。
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl py-16">
        <div className="paper-card p-8 text-center space-y-4">
          <h2 className="font-serif text-2xl text-destructive">{error}</h2>
        </div>
      </div>
    );
  }

  if (members.length === 0) {
    return (
      <div className="mx-auto max-w-2xl py-16">
        <div className="paper-card p-8 text-center space-y-4">
          <BarChart3 className="h-12 w-12 mx-auto text-muted-foreground opacity-50" />
          <h2 className="font-serif text-2xl text-primary">暂无统计数据</h2>
          <p className="text-muted-foreground text-sm">
            请先添加家族成员，统计图表将自动生成。
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <h1 className="font-serif text-3xl font-bold text-primary">
          {family.name}家族统计
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          共 {members.length} 位成员 · 数据实时更新
        </p>
      </header>

      {/* 人口概览卡片 */}
      <PopulationOverview stats={populationStats} />

      {/* 性别比例 + 字辈频率 */}
      <div className="grid gap-4 md:grid-cols-2">
        <GenderPieChart stats={genderStats} />
        <GenerationCharStats data={generationCharStats} />
      </div>

      {/* 世代趋势 + 年龄分布 */}
      <div className="grid gap-4 md:grid-cols-2">
        <GenerationTrend data={generationTrend} />
        <AgeDistribution data={ageDistribution} />
      </div>
    </div>
  );
}
