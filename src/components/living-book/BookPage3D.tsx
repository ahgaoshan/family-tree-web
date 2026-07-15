"use client";

import * as React from "react";
import { gsap } from "gsap";
import { ChevronLeft, ChevronRight, RotateCcw, BookOpen } from "lucide-react";

import { Button } from "@/components/ui/button";
import { BookFront } from "./BookFront";
import { BookBack } from "./BookBack";
import type { Database } from "@/types/database";

type MemberRow = Database["public"]["Tables"]["members"]["Row"];

interface BookPage3DProps {
  member: MemberRow;
}

/**
 * PC 端 3D 翻书交互
 * - CSS 3D perspective + GSAP rotateY 翻书
 * - 正面：成员档案信息
 * - 背面：生平传记
 * - 书脊阴影、页面纹理（宣纸底色 + 旧纸泛黄效果）
 */
export function BookPage3D({ member }: BookPage3DProps) {
  const bookRef = React.useRef<HTMLDivElement>(null);
  const pageRef = React.useRef<HTMLDivElement>(null);
  const [flipped, setFlipped] = React.useState(false);
  const [animating, setAnimating] = React.useState(false);

  // 翻页动画
  const flip = React.useCallback(
    (toFlipped: boolean) => {
      if (animating || !pageRef.current) return;
      setAnimating(true);

      const targetRotation = toFlipped ? -180 : 0;
      const tl = gsap.timeline({
        onComplete: () => {
          setAnimating(false);
        },
      });

      tl.to(pageRef.current, {
        rotateY: targetRotation,
        duration: 0.8,
        ease: "power2.inOut",
        onStart: () => {
          if (!toFlipped) {
            // 翻回正面时，在动画中点切换显示
            setTimeout(() => setFlipped(false), 400);
          }
        },
        onUpdate: function () {
          // 在动画中点切换显示（背面/正面）
          const progress = this.progress();
          if (toFlipped && progress > 0.5 && !flipped) {
            setFlipped(true);
          }
        },
      });

      setFlipped(toFlipped);
    },
    [animating, flipped]
  );

  const handleFlip = () => flip(!flipped);
  const handleReset = () => {
    if (flipped) flip(false);
  };

  return (
    <div className="flex flex-col items-center space-y-4">
      {/* 书本容器：3D 透视 */}
      <div
        className="relative w-full max-w-2xl"
        style={{ perspective: "1200px" }}
      >
        {/* 书底（背面阴影） */}
        <div
          className="absolute inset-0 bg-stone-300/30 dark:bg-stone-700/30 rounded-lg shadow-2xl translate-y-1"
          aria-hidden
        />

        {/* 书本主体 */}
        <div
          ref={bookRef}
          className="relative w-full h-[600px] preserve-3d"
          style={{ transformStyle: "preserve-3d" }}
        >
          {/* 书脊（左侧阴影） */}
          <div
            className="absolute left-0 top-0 bottom-0 w-3 bg-gradient-to-r from-stone-400/60 to-transparent dark:from-stone-600/60 z-10 pointer-events-none"
            aria-hidden
          />

          {/* 翻页元素 */}
          <div
            ref={pageRef}
            className="relative w-full h-full preserve-3d transition-transform"
            style={{
              transformStyle: "preserve-3d",
              transformOrigin: "left center",
            }}
          >
            {/* 正面 */}
            <div
              className="absolute inset-0 backface-hidden rounded-lg shadow-xl overflow-hidden border border-bronze/20"
              style={{ backfaceVisibility: "hidden" }}
            >
              <BookFront member={member} />
            </div>

            {/* 背面（初始旋转 180deg） */}
            <div
              className="absolute inset-0 backface-hidden rounded-lg shadow-xl overflow-hidden border border-bronze/20"
              style={{
                backfaceVisibility: "hidden",
                transform: "rotateY(180deg)",
              }}
            >
              <BookBack member={member} />
            </div>
          </div>

          {/* 书页厚度（右下阴影） */}
          <div
            className="absolute right-0 top-2 bottom-2 w-1 bg-gradient-to-l from-stone-400/40 to-transparent pointer-events-none"
            aria-hidden
          />
        </div>
      </div>

      {/* 控制按钮 */}
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          size="sm"
          onClick={() => flip(false)}
          disabled={!flipped || animating}
        >
          <ChevronLeft className="h-4 w-4 mr-1" />
          档案
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={handleReset}
          disabled={!flipped || animating}
          aria-label="翻回正面"
          className="h-8 w-8"
        >
          <RotateCcw className="h-4 w-4" />
        </Button>
        <Button
          variant="default"
          size="sm"
          onClick={() => flip(true)}
          disabled={flipped || animating}
        >
          生平
          <ChevronRight className="h-4 w-4 ml-1" />
        </Button>
      </div>

      {/* 提示文字 */}
      <p className="text-xs text-muted-foreground flex items-center gap-1">
        <BookOpen className="h-3 w-3" />
        {flipped ? "正在阅读生平传记" : "点击「生平」翻阅传记"}
      </p>
    </div>
  );
}
