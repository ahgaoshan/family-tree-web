"use client";

import * as React from "react";
import { Network, Users, Camera, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FamilyTreeCanvas } from "@/components/graph-2d/FamilyTreeCanvas";
import { useFamily } from "@/app/family-tree/family-context";
import { listMembers, listRelations } from "@/lib/supabase/queries";
import { exportFamilyTree } from "@/lib/import-export/image-exporter";
import type { Database } from "@/types/database";

type MemberRow = Database["public"]["Tables"]["members"]["Row"];
type RelationRow = Database["public"]["Tables"]["relations"]["Row"];

export default function FamilyTreeGraphPage() {
  const { family } = useFamily();

  const [members, setMembers] = React.useState<MemberRow[]>([]);
  const [relations, setRelations] = React.useState<RelationRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const canvasWrapperRef = React.useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = React.useState(false);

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
          setError(e instanceof Error ? e.message : "加载族谱图失败");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [family]);

  const handleExportImage = async () => {
    if (!canvasWrapperRef.current || !family) return;
    setExporting(true);
    try {
      const flowContainer = canvasWrapperRef.current.querySelector(".react-flow");
      if (!flowContainer) {
        alert("未找到族谱图画布");
        return;
      }
      await exportFamilyTree(flowContainer as HTMLElement, family.name, {
        pixelRatio: 2,
        watermark: `${family.name} · ${new Date().toLocaleDateString("zh-CN")}`,
      });
    } catch (e) {
      alert(e instanceof Error ? e.message : "图片导出失败");
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-center space-y-3">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground font-serif">
            正在构建族谱图...
          </p>
        </div>
      </div>
    );
  }

  if (!family) {
    return (
      <div className="mx-auto max-w-2xl py-16">
        <div className="paper-card p-8 text-center space-y-4">
          <Network className="h-12 w-12 mx-auto text-muted-foreground opacity-50" />
          <h2 className="font-serif text-2xl text-primary">家族未加载</h2>
          <p className="text-muted-foreground text-sm">
            请先登录并配置家族信息后再查看族谱图。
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
          <Users className="h-12 w-12 mx-auto text-muted-foreground opacity-50" />
          <h2 className="font-serif text-2xl text-primary">暂无成员数据</h2>
          <p className="text-muted-foreground text-sm">
            请先在成员管理中添加家族成员，族谱图将自动生成。
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl font-bold text-primary">
            {family.name}族谱图
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            共 {members.length} 位成员 · {relations.length} 条关系
            · 左键溯源 / 右键繁衍
          </p>
        </div>
        <Button onClick={handleExportImage} disabled={exporting} variant="outline">
          {exporting ? (
            <Loader2 className="h-4 w-4 mr-1 animate-spin" />
          ) : (
            <Camera className="h-4 w-4 mr-1" />
          )}
          {exporting ? "导出中..." : "导出图片"}
        </Button>
      </header>

      <div ref={canvasWrapperRef}>
        <FamilyTreeCanvas members={members} relations={relations} />
      </div>
    </div>
  );
}
