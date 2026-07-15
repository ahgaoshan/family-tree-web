"use client";

import * as React from "react";
import { BookOpen, Edit3 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { BiographyEditor } from "@/components/rich-editor/BiographyEditor";
import { ReadingMode } from "@/components/rich-editor/ReadingMode";
import { deserializeFromJson, serializeToPlain, type CustomElement, type CustomText } from "@/components/rich-editor/slate-config";
import { updateMember } from "@/lib/supabase/queries";
import type { Database } from "@/types/database";

type MemberRow = Database["public"]["Tables"]["members"]["Row"];

interface BiographySectionProps {
  member: MemberRow;
  canEdit: boolean;
  onChanged?: () => void;
}

type Mode = "view" | "edit" | "reading";

export function BiographySection({
  member,
  canEdit,
  onChanged,
}: BiographySectionProps) {
  const [mode, setMode] = React.useState<Mode>("view");
  const [saving, setSaving] = React.useState(false);

  // 显示用的纯文本（优先用富文本序列化，其次用 biography_plain）
  const displayText = React.useMemo(() => {
    if (member.biography_rich && Array.isArray(member.biography_rich) && member.biography_rich.length > 0) {
      return serializeToPlain(
        deserializeFromJson(member.biography_rich) as unknown as (CustomElement | CustomText)[]
      );
    }
    return member.biography_plain || "";
  }, [member.biography_rich, member.biography_plain]);

  const handleSave = async (rich: unknown[], plain: string) => {
    setSaving(true);
    try {
      await updateMember(member.id, {
        biography_rich: rich,
        biography_plain: plain,
      } as any);
      onChanged?.();
      setMode("view");
    } finally {
      setSaving(false);
    }
  };

  if (mode === "reading") {
    const richContent = member.biography_rich as unknown[] | null;
    return (
      <ReadingMode
        richContent={richContent}
        plainContent={member.biography_plain}
        memberName={member.name}
        onExit={() => setMode("view")}
      />
    );
  }

  if (mode === "edit" && canEdit) {
    const richValue = member.biography_rich as unknown[] | null;
    return (
      <div className="paper-card p-6">
        <BiographyEditor
          initialValue={richValue}
          initialPlain={member.biography_plain}
          onSave={handleSave}
          onReadMode={() => setMode("reading")}
          showReadMode={false}
        />
        <div className="flex justify-end mt-2">
          <Button variant="ghost" onClick={() => setMode("view")}>
            取消
          </Button>
        </div>
      </div>
    );
  }

  // 只读查看模式
  return (
    <div className="paper-card p-6">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-serif text-lg">生平传记</h3>
        <div className="flex gap-2">
          {displayText && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setMode("reading")}
            >
              <BookOpen className="h-4 w-4 mr-1" />
              阅读模式
            </Button>
          )}
          {canEdit && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setMode("edit")}
            >
              <Edit3 className="h-4 w-4 mr-1" />
              编辑生平
            </Button>
          )}
        </div>
      </div>
      {displayText ? (
        <div className="prose prose-sm max-w-none">
          <p className="font-serif text-base leading-relaxed whitespace-pre-wrap">
            {displayText}
          </p>
        </div>
      ) : (
        <p className="text-muted-foreground italic text-sm text-center py-4">
          {canEdit ? `尚无生平内容，点击「编辑生平」开始撰写` : "尚无生平内容"}
        </p>
      )}
    </div>
  );
}
