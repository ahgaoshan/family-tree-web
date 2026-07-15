"use client";

import * as React from "react";
import { gsap } from "gsap";
import { ChevronLeft, ChevronRight, BookOpen, User as UserIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { BookFront } from "./BookFront";
import { BookBack } from "./BookBack";
import { cn } from "@/lib/utils";
import type { Database } from "@/types/database";

type MemberRow = Database["public"]["Tables"]["members"]["Row"];

interface BookPageCardProps {
  member: MemberRow;
}

/**
 * 移动端全屏卡片交互
 * - 左右滑动切换档案/生平
 * - 淡入淡出过渡
 */
export function BookPageCard({ member }: BookPageCardProps) {
  const [page, setPage] = React.useState<"front" | "back">("front");
  const [direction, setDirection] = React.useState<"next" | "prev">("next");
  const frontRef = React.useRef<HTMLDivElement>(null);
  const backRef = React.useRef<HTMLDivElement>(null);
  const touchStartX = React.useRef<number | null>(null);

  const goTo = (target: "front" | "back", dir: "next" | "prev") => {
    if (page === target) return;
    setDirection(dir);
    const fromRef = page === "front" ? frontRef : backRef;
    const toRef = target === "front" ? frontRef : backRef;

    if (fromRef.current && toRef.current) {
      const offset = dir === "next" ? "100%" : "-100%";
      gsap
        .timeline()
        .set(toRef.current, { xPercent: dir === "next" ? 100 : -100, opacity: 0 })
        .to(fromRef.current, {
          xPercent: parseFloat(offset),
          opacity: 0,
          duration: 0.4,
          ease: "power2.inOut",
        })
        .to(
          toRef.current,
          {
            xPercent: 0,
            opacity: 1,
            duration: 0.4,
            ease: "power2.inOut",
          },
          "<"
        );
    }
    setPage(target);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    const threshold = 50;

    if (Math.abs(deltaX) > threshold) {
      if (deltaX < 0) {
        // 向左滑：下一页（front → back）
        if (page === "front") goTo("back", "next");
      } else {
        // 向右滑：上一页（back → front）
        if (page === "back") goTo("front", "prev");
      }
    }
    touchStartX.current = null;
  };

  return (
    <div
      className="relative w-full h-[70vh] overflow-hidden"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* 正面 */}
      <div
        ref={frontRef}
        className={cn(
          "absolute inset-0 transition-opacity",
          page === "front" ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
      >
        <BookFront member={member} />
      </div>

      {/* 背面 */}
      <div
        ref={backRef}
        className={cn(
          "absolute inset-0 transition-opacity",
          page === "back" ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
      >
        <BookBack member={member} />
      </div>

      {/* 翻页指示器 */}
      <div className="absolute bottom-4 left-0 right-0 flex items-center justify-center gap-3 z-10">
        <Button
          variant="outline"
          size="sm"
          onClick={() => goTo("front", "prev")}
          disabled={page === "front"}
        >
          <ChevronLeft className="h-4 w-4 mr-1" />
          档案
        </Button>
        <div className="flex items-center gap-1.5">
          <span
            className={cn(
              "h-2 w-2 rounded-full transition-colors",
              page === "front" ? "bg-primary" : "bg-muted-foreground/30"
            )}
          />
          <span
            className={cn(
              "h-2 w-2 rounded-full transition-colors",
              page === "back" ? "bg-primary" : "bg-muted-foreground/30"
            )}
          />
        </div>
        <Button
          variant="default"
          size="sm"
          onClick={() => goTo("back", "next")}
          disabled={page === "back"}
        >
          生平
          <ChevronRight className="h-4 w-4 ml-1" />
        </Button>
      </div>

      {/* 滑动提示 */}
      <div className="absolute top-4 right-4 z-10 flex items-center gap-1 text-xs text-muted-foreground bg-background/80 backdrop-blur-sm rounded-full px-2 py-1">
        <BookOpen className="h-3 w-3" />
        左右滑动切换
      </div>
    </div>
  );
}
