"use client";

import * as React from "react";
import Link from "next/link";
import { ZoomIn, ZoomOut, Maximize } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Database } from "@/types/database";

type MemberRow = Database["public"]["Tables"]["members"]["Row"];
type EventRow = Database["public"]["Tables"]["family_events"]["Row"];

interface HistoryTimelineProps {
  members: MemberRow[];
  events: EventRow[];
}

type ZoomLevel = "century" | "decade" | "year";

interface TimelineItem {
  id: string;
  type: "member" | "event";
  refId: string;
  startYear: number;
  endYear: number;
  label: string;
  subLabel?: string;
  color: string;
  gender?: "male" | "female" | "other";
  eventType?: string;
}

const GENDER_COLORS = {
  male: "#2D5016", // 松柏绿
  female: "#8B2500", // 朱红
  other: "#B87333", // 古铜
};

const EVENT_COLORS: Record<string, string> = {
  migration: "#1E90FF",
  establishment: "#D4AF37",
  achievement: "#32CD32",
  disaster: "#8B0000",
  celebration: "#FF69B4",
  birth: "#FF6B6B",
  death: "#696969",
  marriage: "#FFD700",
  other: "#999999",
};

const EVENT_LABELS: Record<string, string> = {
  migration: "迁徙",
  establishment: "立业",
  achievement: "功成",
  disaster: "灾祸",
  celebration: "庆典",
  birth: "诞辰",
  death: "辞世",
  marriage: "婚嫁",
  other: "事件",
};

/**
 * 历史时间轴组件
 * 自研 SVG 横向时间轴
 */
export function HistoryTimeline({ members, events }: HistoryTimelineProps) {
  const [zoomLevel, setZoomLevel] = React.useState<ZoomLevel>("decade");
  const [hoveredItem, setHoveredItem] = React.useState<TimelineItem | null>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = React.useState(1200);

  // 监听容器宽度变化
  React.useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerWidth(entry.contentRect.width);
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // 构建时间轴数据
  const items = React.useMemo<TimelineItem[]>(() => {
    const memberItems: TimelineItem[] = members
      .filter((m) => m.birth_year != null)
      .map((m) => ({
        id: `member-${m.id}`,
        type: "member" as const,
        refId: m.id,
        startYear: m.birth_year as number,
        endYear: m.is_alive
          ? new Date().getFullYear()
          : (m.death_year ?? (m.birth_year as number) + 70),
        label: m.name,
        subLabel: m.courtesy_name ? `字 ${m.courtesy_name}` : undefined,
        color: GENDER_COLORS[m.gender],
        gender: m.gender,
      }));

    const eventItems: TimelineItem[] = events
      .filter((e) => e.event_year != null)
      .map((e) => ({
        id: `event-${e.id}`,
        type: "event" as const,
        refId: e.id,
        startYear: e.event_year as number,
        endYear: e.event_year as number,
        label: e.title,
        subLabel: EVENT_LABELS[e.event_type] ?? "事件",
        color: EVENT_COLORS[e.event_type] ?? "#999",
        eventType: e.event_type,
      }));

    return [...memberItems, ...eventItems].sort((a, b) => a.startYear - b.startYear);
  }, [members, events]);

  // 计算时间范围
  const { minYear, maxYear, yearRange } = React.useMemo(() => {
    if (items.length === 0) {
      const now = new Date().getFullYear();
      return { minYear: now - 100, maxYear: now, yearRange: 100 };
    }
    const min = Math.min(...items.map((i) => i.startYear));
    const max = Math.max(...items.map((i) => i.endYear));
    const range = max - min || 10;
    // 添加边距
    return {
      minYear: min - Math.ceil(range * 0.05),
      maxYear: max + Math.ceil(range * 0.05),
      yearRange: range + Math.ceil(range * 0.1),
    };
  }, [items]);

  // 根据缩放级别计算刻度间隔
  const tickInterval = React.useMemo(() => {
    switch (zoomLevel) {
      case "century":
        return 100;
      case "decade":
        return 10;
      case "year":
        return 1;
    }
  }, [zoomLevel]);

  // 生成刻度
  const ticks = React.useMemo(() => {
    const result: number[] = [];
    const start = Math.floor(minYear / tickInterval) * tickInterval;
    for (let y = start; y <= maxYear; y += tickInterval) {
      result.push(y);
    }
    return result;
  }, [minYear, maxYear, tickInterval]);

  // 年份 → X 坐标
  const yearToX = React.useCallback(
    (year: number): number => {
      const padding = 60;
      const usableWidth = containerWidth - padding * 2;
      const ratio = (year - minYear) / yearRange;
      return padding + ratio * usableWidth;
    },
    [containerWidth, minYear, yearRange]
  );

  // 缩放操作
  const zoomIn = () => {
    if (zoomLevel === "century") setZoomLevel("decade");
    else if (zoomLevel === "decade") setZoomLevel("year");
  };
  const zoomOut = () => {
    if (zoomLevel === "year") setZoomLevel("decade");
    else if (zoomLevel === "decade") setZoomLevel("century");
  };

  // 适应视图
  const fitView = () => setZoomLevel("decade");

  if (items.length === 0) {
    return (
      <div className="paper-card p-12 text-center text-muted-foreground">
        <p className="font-serif">暂无时间轴数据，请先添加成员或事件</p>
      </div>
    );
  }

  const svgHeight = Math.max(400, items.length * 24 + 100);
  const rowHeight = 24;
  const topPadding = 60;

  return (
    <div ref={containerRef} className="relative w-full">
      {/* 缩放控件 */}
      <div className="absolute top-2 right-2 z-10 flex gap-1 bg-background/90 backdrop-blur-sm rounded-md border border-border p-1">
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={zoomIn} disabled={zoomLevel === "year"} title="放大">
          <ZoomIn className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={zoomOut} disabled={zoomLevel === "century"} title="缩小">
          <ZoomOut className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={fitView} title="适应">
          <Maximize className="h-4 w-4" />
        </Button>
      </div>

      {/* 缩放级别提示 */}
      <div className="absolute top-2 left-2 z-10 bg-background/90 backdrop-blur-sm rounded-md border border-border px-3 py-1 text-xs">
        {zoomLevel === "century" && "按世纪显示"}
        {zoomLevel === "decade" && "按年代显示"}
        {zoomLevel === "year" && "按年份显示"}
      </div>

      {/* SVG 时间轴 */}
      <div className="overflow-x-auto border border-border rounded-lg bg-muted/5">
        <svg
          width={containerWidth}
          height={svgHeight}
          className="block"
          style={{ minWidth: 800 }}
        >
          {/* 背景网格线 */}
          {ticks.map((year) => {
            const x = yearToX(year);
            return (
              <g key={`tick-${year}`}>
                <line
                  x1={x}
                  y1={topPadding - 20}
                  x2={x}
                  y2={svgHeight - 20}
                  stroke="hsl(var(--border))"
                  strokeWidth={1}
                  strokeDasharray="2,4"
                  opacity={0.5}
                />
                <text
                  x={x}
                  y={topPadding - 25}
                  textAnchor="middle"
                  fontSize={11}
                  fill="hsl(var(--muted-foreground))"
                  className="font-mono"
                >
                  {year}
                </text>
              </g>
            );
          })}

          {/* 主轴 */}
          <line
            x1={60}
            y1={topPadding - 10}
            x2={containerWidth - 60}
            y2={topPadding - 10}
            stroke="hsl(var(--primary))"
            strokeWidth={2}
          />

          {/* 成员生命线段 + 事件标记 */}
          {items.map((item, idx) => {
            const y = topPadding + idx * rowHeight + 10;
            const startX = yearToX(item.startYear);
            const endX = yearToX(item.endYear);
            const isEvent = item.type === "event";

            return (
              <g
                key={item.id}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredItem(item)}
                onMouseLeave={() => setHoveredItem(null)}
              >
                {/* 成员生命线段 */}
                {!isEvent && (
                  <>
                    <line
                      x1={startX}
                      y1={y}
                      x2={endX}
                      y2={y}
                      stroke={item.color}
                      strokeWidth={4}
                      strokeLinecap="round"
                      opacity={hoveredItem?.id === item.id ? 1 : 0.8}
                    />
                    {/* 出生点 */}
                    <circle cx={startX} cy={y} r={4} fill={item.color} />
                    {/* 去世点 */}
                    {item.endYear < new Date().getFullYear() && (
                      <circle cx={endX} cy={y} r={4} fill={item.color} stroke="hsl(var(--background))" strokeWidth={2} />
                    )}
                    {/* 姓名 */}
                    <text
                      x={startX + 8}
                      y={y - 6}
                      fontSize={11}
                      fill="hsl(var(--foreground))"
                      className="font-serif"
                    >
                      {item.label}
                      {item.subLabel && (
                        <tspan fontSize={9} fill="hsl(var(--muted-foreground))">
                          {" "}{item.subLabel}
                        </tspan>
                      )}
                    </text>
                  </>
                )}

                {/* 事件标记（菱形） */}
                {isEvent && (
                  <>
                    <polygon
                      points={`${startX},${y - 5} ${startX + 5},${y} ${startX},${y + 5} ${startX - 5},${y}`}
                      fill={item.color}
                      stroke="hsl(var(--background))"
                      strokeWidth={1}
                      opacity={hoveredItem?.id === item.id ? 1 : 0.8}
                    />
                    <text
                      x={startX + 8}
                      y={y + 3}
                      fontSize={10}
                      fill={item.color}
                      className="font-serif"
                    >
                      {item.label}
                    </text>
                  </>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* 悬浮提示卡片 */}
      {hoveredItem && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 bg-background/95 backdrop-blur-sm rounded-md border border-border px-4 py-2 shadow-lg max-w-md">
          <p className="font-serif font-bold text-sm text-primary">
            {hoveredItem.label}
          </p>
          {hoveredItem.subLabel && (
            <p className="text-xs text-muted-foreground">
              {hoveredItem.subLabel}
            </p>
          )}
          <p className="text-xs font-mono mt-1">
            {hoveredItem.startYear}
            {hoveredItem.endYear !== hoveredItem.startYear && ` – ${hoveredItem.endYear}`}
          </p>
          {hoveredItem.type === "member" && (
            <Link
              href={`/family-tree/${hoveredItem.refId}`}
              className="text-xs text-primary underline mt-1 inline-block"
            >
              查看详情 →
            </Link>
          )}
        </div>
      )}

      {/* 图例 */}
      <div className="mt-4 flex flex-wrap gap-4 text-xs">
        <div className="flex items-center gap-1">
          <span className="w-4 h-1 rounded" style={{ backgroundColor: GENDER_COLORS.male }} />
          男性
        </div>
        <div className="flex items-center gap-1">
          <span className="w-4 h-1 rounded" style={{ backgroundColor: GENDER_COLORS.female }} />
          女性
        </div>
        <div className="flex items-center gap-1">
          <span className="w-4 h-1 rounded" style={{ backgroundColor: GENDER_COLORS.other }} />
          其他
        </div>
        <div className="flex items-center gap-1">
          <span className="w-2 h-2 rotate-45" style={{ backgroundColor: EVENT_COLORS.migration }} />
          家族事件
        </div>
      </div>
    </div>
  );
}
