"use client";

import * as React from "react";
import { gsap } from "gsap";
import { Pause, Play, RotateCcw, X, FastForward, Snail } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  serializeToPlain,
  deserializeFromJson,
  type CustomElement,
  type CustomText,
} from "./slate-config";

interface ReadingModeProps {
  /** 富文本 JSON */
  richContent: unknown[] | null;
  /** 纯文本（备用，富文本为空时使用） */
  plainContent?: string | null;
  /** 成员姓名（标题用） */
  memberName?: string;
  onExit: () => void;
}

const SPEED_OPTIONS = [
  { value: 0.5, label: "慢", icon: Snail },
  { value: 1, label: "常", icon: Play },
  { value: 2, label: "快", icon: FastForward },
];

export function ReadingMode({
  richContent,
  plainContent,
  memberName,
  onExit,
}: ReadingModeProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const timelineRef = React.useRef<gsap.core.Timeline | null>(null);

  const [playing, setPlaying] = React.useState(true);
  const [speed, setSpeed] = React.useState(1);
  const [progress, setProgress] = React.useState(0);

  // 提取纯文本
  const text = React.useMemo(() => {
    if (richContent && Array.isArray(richContent) && richContent.length > 0) {
      return serializeToPlain(
        deserializeFromJson(richContent) as unknown as (CustomElement | CustomText)[]
      );
    }
    return plainContent || "";
  }, [richContent, plainContent]);

  // 按段落分割，每段再按字符分割
  const paragraphs = React.useMemo(() => {
    return text
      .split(/\n+/)
      .filter((p) => p.trim().length > 0)
      .map((p) => Array.from(p));
  }, [text]);

  // 构建 GSAP 动画
  React.useEffect(() => {
    if (!containerRef.current) return;
    const chars = Array.from(
      containerRef.current.querySelectorAll<HTMLElement>("[data-char]")
    );
    if (chars.length === 0) return;

    // 清理旧动画
    timelineRef.current?.kill();

    // 初始状态：所有字隐藏
    gsap.set(chars, {
      clipPath: "inset(0 100% 0 0)",
      opacity: 0.2,
    });

    // 创建时间线
    const tl = gsap.timeline({
      paused: false,
      onUpdate: () => {
        setProgress(tl.progress());
      },
      onComplete: () => {
        setPlaying(false);
      },
    });

    // 逐字动画：毛笔扫过效果
    chars.forEach((char, i) => {
      tl.to(
        char,
        {
          clipPath: "inset(0 0% 0 0)",
          opacity: 1,
          duration: 0.18,
          ease: "power2.out",
        },
        i * 0.08
      );
    });

    timelineRef.current = tl;

    return () => {
      tl.kill();
    };
  }, [text]);

  // 速度变化
  React.useEffect(() => {
    if (timelineRef.current) {
      timelineRef.current.timeScale(speed);
    }
  }, [speed]);

  // 播放/暂停
  React.useEffect(() => {
    if (!timelineRef.current) return;
    if (playing) {
      if (timelineRef.current.progress() >= 1) {
        timelineRef.current.restart();
      } else {
        timelineRef.current.play();
      }
    } else {
      timelineRef.current.pause();
    }
  }, [playing]);

  const handleRestart = () => {
    timelineRef.current?.restart();
    setPlaying(true);
  };

  const handleTogglePlay = () => {
    setPlaying((p) => !p);
  };

  return (
    <div className="fixed inset-0 z-50 bg-background overflow-y-auto animate-fade-in">
      {/* 顶部控制栏 */}
      <div className="sticky top-0 z-10 backdrop-blur-sm bg-background/80 border-b border-border">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={onExit} aria-label="退出">
              <X className="h-4 w-4" />
            </Button>
            <h2 className="font-serif text-lg">
              {memberName ? `${memberName} · 生平` : "生平阅读"}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {/* 速度选择 */}
            <div className="flex items-center gap-1 mr-2">
              {SPEED_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                return (
                  <Button
                    key={opt.value}
                    variant={speed === opt.value ? "default" : "ghost"}
                    size="sm"
                    className="h-8 px-2"
                    onClick={() => setSpeed(opt.value)}
                    title={`${opt.label}速`}
                  >
                    <Icon className="h-3 w-3" />
                  </Button>
                );
              })}
            </div>
            <Button
              variant="outline"
              size="icon"
              onClick={handleTogglePlay}
              aria-label={playing ? "暂停" : "继续"}
            >
              {playing ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4" />
              )}
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={handleRestart}
              aria-label="重新开始"
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>
        </div>
        {/* 进度条 */}
        <div className="h-0.5 bg-muted">
          <div
            className="h-full bg-primary transition-all"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
      </div>

      {/* 文字内容 */}
      <div
        ref={containerRef}
        className="max-w-3xl mx-auto px-6 py-12 font-serif text-xl leading-loose"
      >
        {paragraphs.length === 0 ? (
          <p className="text-center text-muted-foreground italic">
            尚无生平内容
          </p>
        ) : (
          paragraphs.map((para, pIdx) => (
            <p key={pIdx} className="mb-6 indent-8">
              {para.map((char, cIdx) => (
                <span
                  key={`${pIdx}-${cIdx}`}
                  data-char
                  className={cn(
                    "inline-block",
                    char === " " && "mx-1"
                  )}
                  style={{ willChange: "clip-path, opacity" }}
                >
                  {char}
                </span>
              ))}
            </p>
          ))
        )}
      </div>

      {/* 朱红"墨迹"装饰 */}
      <div
        className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none opacity-5"
        aria-hidden
      >
        <span className="font-brush text-9xl text-primary">傳</span>
      </div>
    </div>
  );
}
