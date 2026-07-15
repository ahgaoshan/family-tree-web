"use client";

import * as React from "react";
import { Box } from "lucide-react";

import { ForceGraph3DWrapper } from "@/components/graph-3d/ForceGraph3DWrapper";
import { useFamily } from "@/app/family-tree/family-context";
import { listMembers, listRelations } from "@/lib/supabase/queries";
import type { Database } from "@/types/database";

type MemberRow = Database["public"]["Tables"]["members"]["Row"];
type RelationRow = Database["public"]["Tables"]["relations"]["Row"];

export default function Graph3DPage() {
  const { family } = useFamily();

  const [members, setMembers] = React.useState<MemberRow[]>([]);
  const [relations, setRelations] = React.useState<RelationRow[]>([]);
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
        const [memberResult, relationResult] = await Promise.all([
          listMembers(family.id, { pageSize: 1000 }),
          listRelations(family.id),
        ]);
        if (cancelled) return;
        setMembers(memberResult.data);
        setRelations(relationResult);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "加载 3D 关系网失败");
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
            正在构建 3D 关系网...
          </p>
        </div>
      </div>
    );
  }

  if (!family) {
    return (
      <div className="mx-auto max-w-2xl py-16">
        <div className="paper-card p-8 text-center space-y-4">
          <Box className="h-12 w-12 mx-auto text-muted-foreground opacity-50" />
          <h2 className="font-serif text-2xl text-primary">家族未加载</h2>
          <p className="text-muted-foreground text-sm">
            请先登录并配置家族信息后再查看 3D 关系网。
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
          <Box className="h-12 w-12 mx-auto text-muted-foreground opacity-50" />
          <h2 className="font-serif text-2xl text-primary">暂无成员数据</h2>
          <p className="text-muted-foreground text-sm">
            请先添加家族成员，3D 关系网将自动生成。
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <header>
        <h1 className="font-serif text-3xl font-bold text-primary">
          {family.name}3D 关系网
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          共 {members.length} 位成员 · {relations.length} 条关系
          · 选择起止成员可自动巡游
        </p>
      </header>

      <ForceGraph3DWrapper members={members} relations={relations} />
    </div>
  );
}
