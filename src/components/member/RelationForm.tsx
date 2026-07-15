"use client";

import * as React from "react";
import { Loader2, Save } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RELATION_LABELS } from "@/lib/relations/bidirectional";
import type { Database } from "@/types/database";

type MemberRow = Database["public"]["Tables"]["members"]["Row"];
type RelationType = Database["public"]["Tables"]["relations"]["Row"]["relation_type"];
type RelationRow = Database["public"]["Tables"]["relations"]["Row"];

const RELATION_OPTIONS = Object.entries(RELATION_LABELS) as [RelationType, string][];

export interface RelationFormValues {
  /** 关系对方成员 ID（to_member_id） */
  to_member_id: string;
  /** 关系类型：当前成员是对方的什么人（from → to） */
  relation_type: RelationType;
  /** 结婚年份（仅配偶关系） */
  marriage_year: number | null;
  /** 结婚年份显示 */
  marriage_year_display: string | null;
  /** 是否主关系（原配 vs 续弦） */
  is_primary: boolean;
  /** 备注 */
  notes: string | null;
}

interface RelationFormProps {
  /** 当前成员（from 端） */
  currentMember: MemberRow;
  /** 家族所有成员（用于选择对方） */
  familyMembers: MemberRow[];
  /** 现有关系（编辑模式） */
  relation?: RelationRow;
  /** 排除的成员 ID（避免重复关系） */
  excludeMemberIds?: string[];
  onSubmit: (values: RelationFormValues) => Promise<void>;
  onCancel: () => void;
  submitLabel?: string;
}

export function RelationForm({
  currentMember,
  familyMembers,
  relation,
  excludeMemberIds = [],
  onSubmit,
  onCancel,
  submitLabel = "保存",
}: RelationFormProps) {
  const [values, setValues] = React.useState<RelationFormValues>(() => ({
    to_member_id: relation?.to_member_id ?? "",
    relation_type: relation?.relation_type ?? "father",
    marriage_year: relation?.marriage_year ?? null,
    marriage_year_display: relation?.marriage_year_display ?? null,
    is_primary: relation?.is_primary ?? true,
    notes: relation?.notes ?? null,
  }));
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const availableMembers = React.useMemo(
    () =>
      familyMembers.filter(
        (m) =>
          m.id !== currentMember.id && !excludeMemberIds.includes(m.id)
      ),
    [familyMembers, currentMember.id, excludeMemberIds]
  );

  const isSpouse = values.relation_type === "spouse";

  const update = <K extends keyof RelationFormValues>(
    key: K,
    value: RelationFormValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!values.to_member_id) {
      setError("请选择关系对方");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(values);
    } catch (err) {
      setError(err instanceof Error ? err.message : "提交失败");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label>关系对方</Label>
        <Select
          value={values.to_member_id || "__none__"}
          onValueChange={(v) => update("to_member_id", v === "__none__" ? "" : v)}
        >
          <SelectTrigger>
            <SelectValue placeholder="选择家族成员" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__none__">未选择</SelectItem>
            {availableMembers.map((m) => (
              <SelectItem key={m.id} value={m.id}>
                {m.name}
                {m.courtesy_name && `（字 ${m.courtesy_name}）`}
                {m.generation_char && ` · ${m.generation_char}字辈`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">
          当前成员：<span className="font-serif">{currentMember.name}</span>
          ，选择 TA 与谁建立关系
        </p>
      </div>

      <div className="space-y-2">
        <Label>关系类型</Label>
        <Select
          value={values.relation_type}
          onValueChange={(v) => update("relation_type", v as RelationType)}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {RELATION_OPTIONS.map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">
          含义：<span className="font-serif">{currentMember.name}</span>
          {" "}是对方的{" "}
          <span className="font-serif text-primary">
            {RELATION_LABELS[values.relation_type]}
          </span>
          。反向关系将自动创建。
        </p>
      </div>

      {isSpouse && (
        <div className="space-y-4 p-3 border border-border rounded-md bg-muted/30">
          <h4 className="font-serif text-sm">配偶专属信息</h4>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="marriage_year">结婚年份（公历）</Label>
              <Input
                id="marriage_year"
                type="number"
                value={values.marriage_year ?? ""}
                onChange={(e) =>
                  update(
                    "marriage_year",
                    e.target.value === "" ? null : Number(e.target.value)
                  )
                }
                placeholder="如：1920"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="marriage_year_display">结婚年份显示</Label>
              <Input
                id="marriage_year_display"
                value={values.marriage_year_display ?? ""}
                onChange={(e) =>
                  update(
                    "marriage_year_display",
                    e.target.value || null
                  )
                }
                placeholder="如：民国九年"
              />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Switch
              id="is_primary"
              checked={values.is_primary}
              onCheckedChange={(v) => update("is_primary", v)}
            />
            <Label htmlFor="is_primary" className="cursor-pointer">
              原配（非续弦/侧室）
            </Label>
          </div>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="notes">备注</Label>
        <Textarea
          id="notes"
          rows={2}
          value={values.notes ?? ""}
          onChange={(e) => update("notes", e.target.value || null)}
          placeholder="关系补充说明"
        />
      </div>

      {error && (
        <div className="rounded-md border border-destructive/30 bg-destructive/5 p-2 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="flex justify-end gap-2 pt-2 border-t border-border">
        <Button type="button" variant="outline" onClick={onCancel}>
          取消
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              提交中
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              {submitLabel}
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
