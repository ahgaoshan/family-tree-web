"use client";

import * as React from "react";
import { Clock } from "lucide-react";

import { HistoryTimeline } from "@/components/timeline/HistoryTimeline";
import { useFamily } from "@/app/family-tree/family-context";
import { listMembers } from "@/lib/supabase/queries";
import type { Database } from "@/types/database";

type MemberRow = Database["public"]["Tables"]["members"]["Row"];
type EventRow = Database["public"]["Tables"]["family_events"]["Row"];

export default function TimelinePage() {
  const { family } = useFamily();

  const [members, setMembers] = React.useState<MemberRow[]>([]);
  const [events, setEvents] = React.useState<EventRow[]>([]);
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
        // 加载成员
        const memberResult = await listMembers(family.id, { pageSize: 1000 });
        if (cancelled) return;
        setMembers(memberResult.data);

        // 加载家族事件
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        const { data: eventData, error: eventError } = await supabase
          .from("family_events")
          .select("*")
          .eq("family_id", family.id)
          .order("event_year", { ascending: true });

        if (cancelled) return;
        if (eventError) throw eventError;
        setEvents(eventData ?? []);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "加载时间轴失败");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [family]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-center space-y-3">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground font-serif">
            正在加载时间轴...
          </p>
        </div>
      </div>
    );
  }

  if (!family) {
    return (
      <div className="mx-auto max-w-2xl py-16">
        <div className="paper-card p-8 text-center space-y-4">
          <Clock className="h-12 w-12 mx-auto text-muted-foreground opacity-50" />
          <h2 className="font-serif text-2xl text-primary">家族未加载</h2>
          <p className="text-muted-foreground text-sm">
            请先登录并配置家族信息后再查看历史时间轴。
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

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <header>
        <h1 className="font-serif text-3xl font-bold text-primary">
          {family.name}历史时间轴
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {members.length} 位成员生卒年分布 · {events.length} 个家族事件
          · 点击姓名可跳转详情
        </p>
      </header>

      <HistoryTimeline members={members} events={events} />
    </div>
  );
}
