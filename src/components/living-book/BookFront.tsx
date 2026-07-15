"use client";

import * as React from "react";
import { Calendar, MapPin, Award, User, BookOpen, Heart } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { generationToChinese } from "@/lib/chinese/generation-calc";
import { solarToLunarDisplay } from "@/components/shared/LunarDateInput";
import type { Database } from "@/types/database";

type MemberRow = Database["public"]["Tables"]["members"]["Row"];

interface BookFrontProps {
  member: MemberRow;
}

function formatSolarDate(year: number | null, month: number | null, day: number | null): string {
  if (!year) return "未详";
  if (month && day) return `${year}年${month}月${day}日`;
  if (month) return `${year}年${month}月`;
  return `${year}年`;
}

function getLunarDisplay(member: MemberRow, type: "birth" | "death"): string | null {
  const year = type === "birth" ? member.birth_year : member.death_year;
  const month = type === "birth" ? member.birth_month : member.death_month;
  const day = type === "birth" ? member.birth_day : member.death_day;
  const lunar = type === "birth" ? member.birth_year_lunar : member.death_year_lunar;
  if (lunar) return lunar;
  return solarToLunarDisplay(year, month, day);
}

/**
 * Living Book 正面：成员档案信息
 * 拟物化书页风格，宣纸底色 + 旧纸泛黄效果
 */
export function BookFront({ member }: BookFrontProps) {
  return (
    <div className="h-full w-full p-8 md:p-10 flex flex-col bg-gradient-to-br from-amber-50 to-amber-100/80 dark:from-stone-800 dark:to-stone-900">
      {/* 顶部装饰：回纹边框 */}
      <div className="border-t-2 border-vermilion/40 pt-4 mb-6">
        <div className="flex items-center justify-center gap-2 text-vermilion">
          <div className="h-px flex-1 bg-vermilion/30" />
          <BookOpen className="h-4 w-4" />
          <span className="font-brush text-sm tracking-widest">家族档案</span>
          <BookOpen className="h-4 w-4" />
          <div className="h-px flex-1 bg-vermilion/30" />
        </div>
      </div>

      {/* 头像 + 姓名 */}
      <div className="flex flex-col items-center mb-6">
        {member.avatar_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={member.avatar_url}
            alt={member.name}
            className="h-28 w-28 rounded-full object-cover border-4 border-bronze/40 shadow-lg mb-3"
          />
        ) : (
          <div className="h-28 w-28 rounded-full bg-gradient-to-br from-bronze/20 to-bronze/10 flex items-center justify-center font-serif text-5xl text-primary border-4 border-bronze/40 shadow-lg mb-3">
            {member.name.charAt(0)}
          </div>
        )}
        <h2 className="font-serif text-3xl font-bold text-primary text-center">
          {member.name}
        </h2>
        {member.courtesy_name && (
          <p className="text-muted-foreground font-serif mt-1">
            字 {member.courtesy_name}
          </p>
        )}
        <div className="flex gap-2 mt-2 flex-wrap justify-center">
          {member.is_famous && (
            <Badge variant="gold" className="text-xs">家族名人</Badge>
          )}
          {member.generation_char && (
            <Badge variant="vermilion" className="text-xs">
              {member.generation_char}字辈
            </Badge>
          )}
          {!member.is_alive && (
            <Badge variant="outline" className="text-xs">已故</Badge>
          )}
        </div>
      </div>

      {/* 详细信息表 */}
      <div className="flex-1 space-y-3 text-sm">
        <InfoRow
          icon={<User className="h-4 w-4" />}
          label="世代"
          value={generationToChinese(member.generation)}
        />
        {member.branch && (
          <InfoRow
            icon={<User className="h-4 w-4" />}
            label="分支"
            value={member.branch}
          />
        )}
        <InfoRow
          icon={<Calendar className="h-4 w-4" />}
          label="生辰"
          value={
            <>
              <span className="font-mono">{formatSolarDate(member.birth_year, member.birth_month, member.birth_day)}</span>
              {getLunarDisplay(member, "birth") && (
                <span className="text-muted-foreground ml-2 font-serif">
                  {getLunarDisplay(member, "birth")}
                </span>
              )}
            </>
          }
        />
        {!member.is_alive && (
          <InfoRow
            icon={<Heart className="h-4 w-4" />}
            label="卒于"
            value={
              <>
                <span className="font-mono">{formatSolarDate(member.death_year, member.death_month, member.death_day)}</span>
                {getLunarDisplay(member, "death") && (
                  <span className="text-muted-foreground ml-2 font-serif">
                    {getLunarDisplay(member, "death")}
                  </span>
                )}
              </>
            }
          />
        )}
        {member.official_title && (
          <InfoRow
            icon={<Award className="h-4 w-4 text-bronze" />}
            label="功名"
            value={<span className="text-bronze font-serif">{member.official_title}</span>}
          />
        )}
        {member.birth_place && (
          <InfoRow
            icon={<MapPin className="h-4 w-4" />}
            label="籍贯"
            value={
              <>
                <span className="font-serif">{member.birth_place}</span>
                {member.birth_place_modern && (
                  <span className="text-muted-foreground ml-2 text-xs">
                    （今 {member.birth_place_modern}）
                  </span>
                )}
              </>
            }
          />
        )}
        {member.residence && (
          <InfoRow
            icon={<MapPin className="h-4 w-4" />}
            label="居住"
            value={member.residence}
          />
        )}
      </div>

      {/* 底部装饰 */}
      <div className="border-t border-vermilion/20 pt-3 mt-4">
        <p className="text-center text-xs text-muted-foreground font-brush tracking-wider">
          承前启后 · 继往开来
        </p>
      </div>
    </div>
  );
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 py-1 border-b border-amber-200/30 dark:border-stone-700/50">
      <div className="flex items-center gap-2 w-20 shrink-0 text-muted-foreground">
        {icon}
        <span className="text-xs">{label}</span>
      </div>
      <div className="flex-1 font-serif">{value}</div>
    </div>
  );
}
