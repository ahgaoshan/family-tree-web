"use client";

import * as React from "react";
import { ZoomIn, ZoomOut, Maximize, Sparkles, GitBranch, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface TreeControlsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitView: () => void;
  onResetHighlight: () => void;
  /** 当前高亮模式 */
  highlightMode: "none" | "ancestor" | "descendant";
  /** 高亮的成员姓名 */
  highlightMemberName?: string;
}

/**
 * 族谱图控制面板
 * - 缩放（放大/缩小/适应画布）
 * - 重置高亮
 * - 显示当前模式提示
 */
export function TreeControls({
  onZoomIn,
  onZoomOut,
  onFitView,
  onResetHighlight,
  highlightMode,
  highlightMemberName,
}: TreeControlsProps) {
  return (
    <div className="absolute bottom-4 left-4 z-10 flex flex-col gap-2">
      {/* 缩放控件 */}
      <div className="flex gap-1 bg-background/90 backdrop-blur-sm rounded-md border border-border p-1 shadow-md">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={onZoomIn}
          aria-label="放大"
          title="放大"
        >
          <ZoomIn className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={onZoomOut}
          aria-label="缩小"
          title="缩小"
        >
          <ZoomOut className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={onFitView}
          aria-label="适应画布"
          title="适应画布"
        >
          <Maximize className="h-4 w-4" />
        </Button>
      </div>

      {/* 重置高亮按钮 */}
      {highlightMode !== "none" && (
        <Button
          variant="outline"
          size="sm"
          onClick={onResetHighlight}
          className="bg-background/90 backdrop-blur-sm"
        >
          <RotateCcw className="h-4 w-4 mr-1" />
          重置高亮
        </Button>
      )}

      {/* 当前模式提示 */}
      {highlightMode !== "none" && highlightMemberName && (
        <div
          className={cn(
            "flex items-center gap-2 px-3 py-1.5 rounded-md border text-xs font-serif shadow-md",
            highlightMode === "ancestor"
              ? "bg-gold/10 border-gold/40 text-gold-900 dark:text-gold"
              : "bg-gold/10 border-gold/40 text-gold-900 dark:text-gold"
          )}
        >
          {highlightMode === "ancestor" ? (
            <>
              <Sparkles className="h-3 w-3" />
              金线溯源 · {highlightMemberName}
            </>
          ) : (
            <>
              <GitBranch className="h-3 w-3" />
              金扇繁衍 · {highlightMemberName}
            </>
          )}
        </div>
      )}
    </div>
  );
}
