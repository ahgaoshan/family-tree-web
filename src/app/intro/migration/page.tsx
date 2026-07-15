"use client";

import * as React from "react";
import { Route, Save } from "lucide-react";

import { MigrationMap, type MigrationPoint } from "@/components/intro/MigrationMap";
import { useFamily } from "@/app/family-tree/family-context";
import { Button } from "@/components/ui/button";
import type { Database } from "@/types/database";

type FamilyRow = Database["public"]["Tables"]["families"]["Row"];

export default function MigrationPage() {
  const { family, role, refresh } = useFamily();

  const [points, setPoints] = React.useState<MigrationPoint[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [saveMessage, setSaveMessage] = React.useState<string | null>(null);

  // 从 family.migration_route 加载
  React.useEffect(() => {
    if (!family) {
      setLoading(false);
      return;
    }
    try {
      const route = family.migration_route as unknown;
      if (Array.isArray(route)) {
        setPoints(
          route.map((p: any, idx: number) => ({
            id: p.id || `point-${idx}`,
            place: p.place || "",
            year: p.year,
            year_display: p.year_display,
            lat: p.lat ?? 35.8617,
            lng: p.lng ?? 104.1954,
            description: p.description,
          }))
        );
      }
    } catch {
      // 解析失败，使用空数组
    }
    setLoading(false);
  }, [family]);

  const canEdit = role === "admin" || role === "editor";

  const handleSave = async () => {
    if (!family) return;
    setSaving(true);
    setError(null);
    setSaveMessage(null);
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { error: updateError } = await (supabase
        .from("families") as unknown as {
        update: (values: unknown) => { eq: (col: string, val: string) => Promise<{ error: unknown }> };
      }).update({
        migration_route: points,
        updated_at: new Date().toISOString(),
      }).eq("id", family.id);

      if (updateError) throw new Error((updateError as { message?: string }).message ?? String(updateError));
      await refresh();
      setSaveMessage("迁徙路线已保存");
      setTimeout(() => setSaveMessage(null), 3000);
    } catch (e) {
      setError(e instanceof Error ? e.message : "保存失败");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!family) {
    return (
      <div className="mx-auto max-w-2xl py-16">
        <div className="paper-card p-8 text-center space-y-4">
          <Route className="h-12 w-12 mx-auto text-muted-foreground opacity-50" />
          <h2 className="font-serif text-2xl text-primary">家族未加载</h2>
          <p className="text-muted-foreground text-sm">
            请先登录后再查看迁徙路线。
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl font-bold text-primary">
            {family.name}迁徙路线
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            发源地: {family.origin_place || "未详"}
            {family.founded_year && ` · 始祖年份: ${family.founded_year_display || family.founded_year}`}
          </p>
        </div>
        {canEdit && (
          <Button onClick={handleSave} disabled={saving}>
            <Save className="h-4 w-4 mr-1" />
            {saving ? "保存中..." : "保存路线"}
          </Button>
        )}
      </header>

      {error && (
        <div className="paper-card p-4 text-destructive text-sm">
          {error}
        </div>
      )}

      {saveMessage && (
        <div className="paper-card p-4 text-pine-green text-sm bg-pine-green/5">
          {saveMessage}
        </div>
      )}

      <MigrationMap
        points={points}
        editable={canEdit}
        onChanged={setPoints}
      />
    </div>
  );
}
