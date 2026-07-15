// 统计数据聚合工具
// 从 members 数据中计算各类统计指标

import type { Database } from "@/types/database";

type MemberRow = Database["public"]["Tables"]["members"]["Row"];

export interface PopulationStats {
  total: number;
  alive: number;
  deceased: number;
  famous: number;
  thisYearNew: number;
}

export interface GenderStats {
  male: number;
  female: number;
  other: number;
}

export interface GenerationTrendItem {
  generation: number;
  generationLabel: string;
  count: number;
}

export interface AgeDistributionItem {
  range: string;
  min: number;
  max: number;
  count: number;
}

export interface GenerationCharStat {
  char: string;
  count: number;
}

const CN_DIGITS = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];

function toChineseNum(n: number): string {
  if (n <= 0) return "零";
  if (n <= 10) return CN_DIGITS[n];
  if (n < 20) return `十${n % 10 === 0 ? "" : CN_DIGITS[n % 10]}`;
  if (n < 100) {
    const ten = Math.floor(n / 10);
    const one = n % 10;
    return `${CN_DIGITS[ten]}十${one === 0 ? "" : CN_DIGITS[one]}`;
  }
  return String(n);
}

/**
 * 人口概览统计
 */
export function computePopulationStats(members: MemberRow[]): PopulationStats {
  const now = new Date();
  const currentYear = now.getFullYear();

  return {
    total: members.length,
    alive: members.filter((m) => m.is_alive).length,
    deceased: members.filter((m) => !m.is_alive).length,
    famous: members.filter((m) => m.is_famous).length,
    thisYearNew: members.filter(
      (m) => m.birth_year === currentYear
    ).length,
  };
}

/**
 * 性别比例统计
 */
export function computeGenderStats(members: MemberRow[]): GenderStats {
  return {
    male: members.filter((m) => m.gender === "male").length,
    female: members.filter((m) => m.gender === "female").length,
    other: members.filter((m) => m.gender === "other").length,
  };
}

/**
 * 世代增长趋势
 */
export function computeGenerationTrend(members: MemberRow[]): GenerationTrendItem[] {
  const genMap = new Map<number, number>();

  members.forEach((m) => {
    if (m.generation != null && m.generation > 0) {
      genMap.set(m.generation, (genMap.get(m.generation) ?? 0) + 1);
    }
  });

  return Array.from(genMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([gen, count]) => ({
      generation: gen,
      generationLabel: `${toChineseNum(gen)}世`,
      count,
    }));
}

/**
 * 年龄分布（在世成员）
 */
export function computeAgeDistribution(members: MemberRow[]): AgeDistributionItem[] {
  const currentYear = new Date().getFullYear();
  const ranges = [
    { range: "0-10岁", min: 0, max: 10 },
    { range: "11-20岁", min: 11, max: 20 },
    { range: "21-30岁", min: 21, max: 30 },
    { range: "31-40岁", min: 31, max: 40 },
    { range: "41-50岁", min: 41, max: 50 },
    { range: "51-60岁", min: 51, max: 60 },
    { range: "61-70岁", min: 61, max: 70 },
    { range: "71-80岁", min: 71, max: 80 },
    { range: "81-90岁", min: 81, max: 90 },
    { range: "90岁以上", min: 91, max: 200 },
  ];

  const result = ranges.map((r) => ({ ...r, count: 0 }));

  members
    .filter((m) => m.is_alive && m.birth_year)
    .forEach((m) => {
      const age = currentYear - (m.birth_year as number);
      const idx = ranges.findIndex((r) => age >= r.min && age <= r.max);
      if (idx >= 0) {
        result[idx].count++;
      }
    });

  return result;
}

/**
 * 字辈频率统计
 */
export function computeGenerationCharStats(members: MemberRow[]): GenerationCharStat[] {
  const charMap = new Map<string, number>();

  members.forEach((m) => {
    if (m.generation_char) {
      charMap.set(m.generation_char, (charMap.get(m.generation_char) ?? 0) + 1);
    }
  });

  return Array.from(charMap.entries())
    .map(([char, count]) => ({ char, count }))
    .sort((a, b) => b.count - a.count);
}

/**
 * 最大世代数
 */
export function getMaxGeneration(members: MemberRow[]): number {
  return members.reduce((max, m) => {
    return m.generation != null && m.generation > max ? m.generation : max;
  }, 0);
}
