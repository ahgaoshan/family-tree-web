"use client";

import * as React from "react";

import { generationToChinese } from "@/lib/chinese/generation-calc";
import type { Database } from "@/types/database";

type MemberRow = Database["public"]["Tables"]["members"]["Row"];

interface GenerationRulerProps {
  /** 世代范围 [min, max] */
  minGeneration: number;
  maxGeneration: number;
  /** 每个世代在画布上的高度（像素） */
  generationHeight: number;
  /** 画布顶部偏移 */
  offsetY?: number;
}

/**
 * 世代标尺（左侧水墨风竖向刻度）
 * 显示"一世祖""二世祖"...
 */
export function GenerationRuler({
  minGeneration,
  maxGeneration,
  generationHeight,
  offsetY = 0,
}: GenerationRulerProps) {
  const generations = [];
  for (let g = minGeneration; g <= maxGeneration; g++) {
    generations.push(g);
  }

  return (
    <div
      className="absolute left-0 top-0 z-5 pointer-events-none"
      style={{ paddingTop: offsetY }}
    >
      {generations.map((gen) => (
        <div
          key={gen}
          className="flex items-center gap-2"
          style={{ height: generationHeight }}
        >
          <div className="w-1 h-12 bg-gradient-to-b from-primary/40 to-primary/10 rounded-r" />
          <div className="flex flex-col">
            <span className="font-serif text-xs text-primary/80 whitespace-nowrap">
              {generationToChinese(gen)}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
