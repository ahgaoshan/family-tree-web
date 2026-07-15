"use client";

import * as React from "react";
import { BookOpen } from "lucide-react";

import { serializeToPlain, deserializeFromJson, type CustomElement, type CustomText } from "@/components/rich-editor/slate-config";
import type { Database } from "@/types/database";

type MemberRow = Database["public"]["Tables"]["members"]["Row"];

interface BookBackProps {
  member: MemberRow;
}

/**
 * Living Book 背面：生平传记
 * 只读模式，宣纸底色 + 旧纸泛黄效果
 */
export function BookBack({ member }: BookBackProps) {
  const text = React.useMemo(() => {
    if (member.biography_rich && Array.isArray(member.biography_rich) && member.biography_rich.length > 0) {
      return serializeToPlain(
        deserializeFromJson(member.biography_rich) as unknown as (CustomElement | CustomText)[]
      );
    }
    return member.biography_plain || "";
  }, [member.biography_rich, member.biography_plain]);

  return (
    <div className="h-full w-full p-8 md:p-10 flex flex-col bg-gradient-to-br from-amber-50 to-amber-100/80 dark:from-stone-800 dark:to-stone-900">
      {/* 顶部装饰 */}
      <div className="border-t-2 border-vermilion/40 pt-4 mb-6">
        <div className="flex items-center justify-center gap-2 text-vermilion">
          <div className="h-px flex-1 bg-vermilion/30" />
          <BookOpen className="h-4 w-4" />
          <span className="font-brush text-sm tracking-widest">生平传记</span>
          <BookOpen className="h-4 w-4" />
          <div className="h-px flex-1 bg-vermilion/30" />
        </div>
      </div>

      {/* 成员姓名 */}
      <div className="text-center mb-4">
        <h2 className="font-serif text-2xl font-bold text-primary">
          {member.name}
          {member.courtesy_name && (
            <span className="text-muted-foreground text-base ml-2">
              字 {member.courtesy_name}
            </span>
          )}
        </h2>
      </div>

      {/* 生平内容 */}
      <div className="flex-1 overflow-y-auto">
        {text ? (
          <div className="prose prose-sm max-w-none">
            <p className="font-serif text-base leading-loose whitespace-pre-wrap first-line-indent:2em indent-8">
              {text}
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
            <BookOpen className="h-12 w-12 mb-3 opacity-20" />
            <p className="font-serif italic">尚无生平记载</p>
          </div>
        )}
      </div>

      {/* 底部装饰 */}
      <div className="border-t border-vermilion/20 pt-3 mt-4">
        <p className="text-center text-xs text-muted-foreground font-brush tracking-wider">
          {member.is_alive ? "在世" : "已故"} · {member.generation_char ? `${member.generation_char}字辈` : ""}
        </p>
      </div>
    </div>
  );
}
