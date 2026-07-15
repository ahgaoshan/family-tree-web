"use client";

import * as React from "react";
import { Lunar, Solar } from "lunar-javascript";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/**
 * 历史年号映射（用于农历年份显示）
 * 公历年份 → 年号显示
 */
function getEraYear(year: number): string {
  if (year >= 1949) {
    return `共和国${numberToChinese(year - 1948)}年`;
  }
  if (year >= 1912 && year <= 1948) {
    return `民国${numberToChinese(year - 1911)}年`;
  }
  if (year >= 1909 && year <= 1911) {
    return `宣统${numberToChinese(year - 1908)}年`;
  }
  if (year >= 1875 && year <= 1908) {
    return `光绪${numberToChinese(year - 1874)}年`;
  }
  if (year >= 1851 && year <= 1874) {
    return `咸丰${numberToChinese(year - 1850)}年`;
  }
  if (year >= 1821 && year <= 1850) {
    return `道光${numberToChinese(year - 1820)}年`;
  }
  if (year >= 1796 && year <= 1820) {
    return `嘉庆${numberToChinese(year - 1795)}年`;
  }
  if (year >= 1736 && year <= 1795) {
    return `乾隆${numberToChinese(year - 1735)}年`;
  }
  if (year >= 1723 && year <= 1735) {
    return `雍正${numberToChinese(year - 1722)}年`;
  }
  if (year >= 1662 && year <= 1722) {
    return `康熙${numberToChinese(year - 1661)}年`;
  }
  if (year >= 1636 && year <= 1661) {
    return `顺治${numberToChinese(year - 1635)}年`;
  }
  if (year >= 1368 && year < 1636) {
    return `明${year}年`;
  }
  if (year >= 1271 && year < 1368) {
    return `元${year}年`;
  }
  return `公元${year}年`;
}

const CN_DIGITS = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九"];

function numberToChinese(n: number): string {
  if (n <= 0) return "元";
  if (n < 10) return CN_DIGITS[n];
  if (n < 20) return `十${n % 10 === 0 ? "" : CN_DIGITS[n % 10]}`;
  if (n < 100) {
    const ten = Math.floor(n / 10);
    const one = n % 10;
    return `${CN_DIGITS[ten]}十${one === 0 ? "" : CN_DIGITS[one]}`;
  }
  return String(n);
}

/**
 * 公历日期 → 农历显示字符串
 * 失败时返回 null
 */
export function solarToLunarDisplay(
  year: number | null,
  month: number | null,
  day: number | null
): string | null {
  if (!year) return null;
  try {
    const solar = Solar.fromYmd(year, month || 1, day || 1);
    const lunar = Lunar.fromSolar(solar);
    const ganzhi = lunar.getYearInGanZhi();
    const era = getEraYear(year);
    const lunarMonth = lunar.getMonthInChinese();
    const lunarDay = lunar.getDayInChinese();
    if (month && day) {
      return `${era}（${ganzhi}年）${lunarMonth}月${lunarDay}`;
    }
    return `${era}（${ganzhi}年）`;
  } catch {
    return null;
  }
}

export interface LunarDateInputProps {
  /** 公历年 */
  year: number | null;
  /** 公历月（1-12，可空） */
  month: number | null;
  /** 公历日（1-31，可空） */
  day: number | null;
  /** 农历显示字符串（备份/手输） */
  lunarDisplay?: string | null;
  /** 是否显示农历显示输入框 */
  showLunarInput?: boolean;
  /** 字段前缀（如 "birth" → "birth_year"） */
  prefix: string;
  /** 标签（如 "出生"） */
  label: string;
  onYearChange: (value: number | null) => void;
  onMonthChange: (value: number | null) => void;
  onDayChange: (value: number | null) => void;
  onLunarChange?: (value: string | null) => void;
  className?: string;
}

/**
 * 农历日期输入组件
 * - 输入公历年月日，自动同步显示农历字符串
 * - 支持手动编辑农历显示（如"光绪二十年五月初三"）
 */
export function LunarDateInput({
  year,
  month,
  day,
  lunarDisplay,
  showLunarInput = true,
  prefix,
  label,
  onYearChange,
  onMonthChange,
  onDayChange,
  onLunarChange,
  className,
}: LunarDateInputProps) {
  const autoLunar = React.useMemo(
    () => solarToLunarDisplay(year, month, day),
    [year, month, day]
  );
  const display = lunarDisplay || autoLunar;

  return (
    <div className={cn("space-y-2", className)}>
      <Label>{label}</Label>
      <div className="grid grid-cols-3 gap-2">
        <div>
          <Input
            type="number"
            inputMode="numeric"
            placeholder="年"
            value={year ?? ""}
            onChange={(e) => {
              const v = e.target.value;
              onYearChange(v === "" ? null : Number(v));
            }}
            aria-label={`${label}年`}
          />
        </div>
        <div>
          <Input
            type="number"
            inputMode="numeric"
            placeholder="月"
            min={1}
            max={12}
            value={month ?? ""}
            onChange={(e) => {
              const v = e.target.value;
              onMonthChange(v === "" ? null : Number(v));
            }}
            aria-label={`${label}月`}
          />
        </div>
        <div>
          <Input
            type="number"
            inputMode="numeric"
            placeholder="日"
            min={1}
            max={31}
            value={day ?? ""}
            onChange={(e) => {
              const v = e.target.value;
              onDayChange(v === "" ? null : Number(v));
            }}
            aria-label={`${label}日`}
          />
        </div>
      </div>
      {showLunarInput && (
        <div className="space-y-1">
          <Label htmlFor={`${prefix}_lunar`} className="text-xs text-muted-foreground">
            农历显示{autoLunar ? `（自动：${autoLunar}）` : ""}
          </Label>
          <Input
            id={`${prefix}_lunar`}
            placeholder="如：光绪二十年甲午年五月初三"
            value={lunarDisplay ?? ""}
            onChange={(e) => {
              onLunarChange?.(e.target.value || null);
            }}
          />
        </div>
      )}
      {display && !showLunarInput && (
        <p className="text-xs text-muted-foreground font-serif">农历：{display}</p>
      )}
    </div>
  );
}
