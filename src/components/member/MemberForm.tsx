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
import { MemberAvatar } from "@/components/member/MemberAvatar";
import { LunarDateInput } from "@/components/shared/LunarDateInput";
import {
  calculateGeneration,
  generationToChinese,
  parseGenerationChars,
} from "@/lib/chinese/generation-calc";
import type { Database } from "@/types/database";
import type { Gender } from "@/types/database";

type MemberRow = Database["public"]["Tables"]["members"]["Row"];
type MemberInsert = Database["public"]["Tables"]["members"]["Insert"];
type MemberUpdate = Database["public"]["Tables"]["members"]["Update"];
type FamilyRow = Database["public"]["Tables"]["families"]["Row"];

export interface MemberFormValues {
  name: string;
  courtesy_name: string | null;
  gender: Gender;
  generation_char: string | null;
  generation: number | null;
  branch: string | null;
  birth_year: number | null;
  birth_month: number | null;
  birth_day: number | null;
  birth_year_lunar: string | null;
  death_year: number | null;
  death_month: number | null;
  death_day: number | null;
  death_year_lunar: string | null;
  is_alive: boolean;
  birth_place: string | null;
  birth_place_modern: string | null;
  death_place: string | null;
  residence: string | null;
  official_title: string | null;
  is_famous: boolean;
  avatar_url: string | null;
  biography_plain: string | null;
}

interface MemberFormProps {
  family: FamilyRow;
  /** 现有成员（编辑模式） */
  member?: MemberRow;
  /** 父辈世代（用于自动计算子辈世代） */
  parentGeneration?: number | null;
  /** 提交回调 */
  onSubmit: (values: MemberFormValues) => Promise<void>;
  /** 取消回调 */
  onCancel: () => void;
  /** 提交按钮文案 */
  submitLabel?: string;
}

const GENDER_OPTIONS: { value: Gender; label: string }[] = [
  { value: "male", label: "男" },
  { value: "female", label: "女" },
  { value: "other", label: "其他" },
];

function memberToValues(member: MemberRow): MemberFormValues {
  return {
    name: member.name,
    courtesy_name: member.courtesy_name,
    gender: member.gender,
    generation_char: member.generation_char,
    generation: member.generation,
    branch: member.branch,
    birth_year: member.birth_year,
    birth_month: member.birth_month,
    birth_day: member.birth_day,
    birth_year_lunar: member.birth_year_lunar,
    death_year: member.death_year,
    death_month: member.death_month,
    death_day: member.death_day,
    death_year_lunar: member.death_year_lunar,
    is_alive: member.is_alive,
    birth_place: member.birth_place,
    birth_place_modern: member.birth_place_modern,
    death_place: member.death_place,
    residence: member.residence,
    official_title: member.official_title,
    is_famous: member.is_famous,
    avatar_url: member.avatar_url,
    biography_plain: member.biography_plain,
  };
}

function emptyValues(parentGeneration?: number | null): MemberFormValues {
  return {
    name: "",
    courtesy_name: null,
    gender: "male",
    generation_char: null,
    generation: parentGeneration != null ? parentGeneration + 1 : null,
    branch: null,
    birth_year: null,
    birth_month: null,
    birth_day: null,
    birth_year_lunar: null,
    death_year: null,
    death_month: null,
    death_day: null,
    death_year_lunar: null,
    is_alive: true,
    birth_place: null,
    birth_place_modern: null,
    death_place: null,
    residence: null,
    official_title: null,
    is_famous: false,
    avatar_url: null,
    biography_plain: null,
  };
}

export function MemberForm({
  family,
  member,
  parentGeneration,
  onSubmit,
  onCancel,
  submitLabel = "保存",
}: MemberFormProps) {
  const [values, setValues] = React.useState<MemberFormValues>(() =>
    member ? memberToValues(member) : emptyValues(parentGeneration)
  );
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // 字辈选项（来自 family.generation_chars）
  const generationCharOptions = React.useMemo(
    () => parseGenerationChars(family.generation_chars),
    [family.generation_chars]
  );

  // 自动计算世代
  const computedGeneration = React.useMemo(
    () =>
      calculateGeneration({
        generationChar: values.generation_char,
        familyGenerationChars: family.generation_chars,
        parentGeneration,
      }),
    [values.generation_char, family.generation_chars, parentGeneration]
  );

  const effectiveGeneration = computedGeneration ?? values.generation;

  const update = <K extends keyof MemberFormValues>(
    key: K,
    value: MemberFormValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!values.name.trim()) {
      setError("姓名为必填项");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        ...values,
        generation: effectiveGeneration,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "提交失败");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* 头像 + 基础信息 */}
      <section className="space-y-4">
        <h3 className="font-serif text-lg border-b border-border pb-2">
          基础信息
        </h3>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <MemberAvatar
            memberId={member?.id}
            familyId={family.id}
            url={values.avatar_url}
            fallbackName={values.name || family.surname}
            onUploaded={(url) => update("avatar_url", url)}
            size="lg"
          />
          <div className="flex-1 grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">
                姓名 <span className="text-destructive">*</span>
              </Label>
              <Input
                id="name"
                value={values.name}
                onChange={(e) => update("name", e.target.value)}
                placeholder="如：李德明"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="courtesy_name">字</Label>
              <Input
                id="courtesy_name"
                value={values.courtesy_name ?? ""}
                onChange={(e) =>
                  update("courtesy_name", e.target.value || null)
                }
                placeholder="如：子厚"
              />
            </div>
            <div className="space-y-2">
              <Label>性别</Label>
              <Select
                value={values.gender}
                onValueChange={(v) => update("gender", v as Gender)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {GENDER_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>字辈</Label>
              <Select
                value={values.generation_char ?? "__none__"}
                onValueChange={(v) =>
                  update("generation_char", v === "__none__" ? null : v)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="选择字辈" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">无</SelectItem>
                  {generationCharOptions.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>世代</Label>
              <Input
                value={generationToChinese(effectiveGeneration)}
                readOnly
                className="bg-muted/50 font-serif"
              />
              <p className="text-xs text-muted-foreground">
                依据字辈序列或父辈世代自动推算
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="branch">分支/房系</Label>
              <Input
                id="branch"
                value={values.branch ?? ""}
                onChange={(e) => update("branch", e.target.value || null)}
                placeholder="如：长子房"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 生卒年月 */}
      <section className="space-y-4">
        <h3 className="font-serif text-lg border-b border-border pb-2">
          生卒年月
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <LunarDateInput
            prefix="birth"
            label="出生（公历）"
            year={values.birth_year}
            month={values.birth_month}
            day={values.birth_day}
            lunarDisplay={values.birth_year_lunar}
            onYearChange={(v) => update("birth_year", v)}
            onMonthChange={(v) => update("birth_month", v)}
            onDayChange={(v) => update("birth_day", v)}
            onLunarChange={(v) => update("birth_year_lunar", v)}
          />
          <LunarDateInput
            prefix="death"
            label="去世（公历）"
            year={values.death_year}
            month={values.death_month}
            day={values.death_day}
            lunarDisplay={values.death_year_lunar}
            onYearChange={(v) => update("death_year", v)}
            onMonthChange={(v) => update("death_month", v)}
            onDayChange={(v) => update("death_day", v)}
            onLunarChange={(v) => update("death_year_lunar", v)}
          />
        </div>
        <div className="flex items-center gap-3">
          <Switch
            checked={values.is_alive}
            onCheckedChange={(v) => update("is_alive", v)}
            id="is_alive"
          />
          <Label htmlFor="is_alive">在世</Label>
        </div>
      </section>

      {/* 地点信息 */}
      <section className="space-y-4">
        <h3 className="font-serif text-lg border-b border-border pb-2">
          地点信息
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="birth_place">出生地（古地名）</Label>
            <Input
              id="birth_place"
              value={values.birth_place ?? ""}
              onChange={(e) => update("birth_place", e.target.value || null)}
              placeholder="如：江南苏州府吴县"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="birth_place_modern">出生地（现代地名）</Label>
            <Input
              id="birth_place_modern"
              value={values.birth_place_modern ?? ""}
              onChange={(e) =>
                update("birth_place_modern", e.target.value || null)
              }
              placeholder="如：江苏省苏州市吴中区"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="death_place">去世地</Label>
            <Input
              id="death_place"
              value={values.death_place ?? ""}
              onChange={(e) => update("death_place", e.target.value || null)}
              placeholder="如：北京"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="residence">居住地</Label>
            <Input
              id="residence"
              value={values.residence ?? ""}
              onChange={(e) => update("residence", e.target.value || null)}
              placeholder="如：上海"
            />
          </div>
        </div>
      </section>

      {/* 功名标记 */}
      <section className="space-y-4">
        <h3 className="font-serif text-lg border-b border-border pb-2">
          功名与标记
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="official_title">官职/功名</Label>
            <Input
              id="official_title"
              value={values.official_title ?? ""}
              onChange={(e) =>
                update("official_title", e.target.value || null)
              }
              placeholder="如：进士、举人、翰林院编修"
            />
          </div>
          <div className="flex items-center gap-3 sm:pt-8">
            <Switch
              checked={values.is_famous}
              onCheckedChange={(v) => update("is_famous", v)}
              id="is_famous"
            />
            <Label htmlFor="is_famous">家族名人</Label>
          </div>
        </div>
      </section>

      {/* 生平简介（纯文本，富文本由 T7 处理） */}
      <section className="space-y-4">
        <h3 className="font-serif text-lg border-b border-border pb-2">
          生平简介
        </h3>
        <div className="space-y-2">
          <Label htmlFor="biography_plain">生平（纯文本）</Label>
          <Textarea
            id="biography_plain"
            rows={5}
            value={values.biography_plain ?? ""}
            onChange={(e) =>
              update("biography_plain", e.target.value || null)
            }
            placeholder="简述生平事迹，富文本版本可在详情页编辑"
          />
        </div>
      </section>

      {error && (
        <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="flex justify-end gap-2 pt-4 border-t border-border">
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
