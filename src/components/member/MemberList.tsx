"use client";

import * as React from "react";
import Link from "next/link";
import {
  Edit2,
  Trash2,
  Users as UsersIcon,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { generationToChinese } from "@/lib/chinese/generation-calc";
import type { Database } from "@/types/database";

type MemberRow = Database["public"]["Tables"]["members"]["Row"];

interface MemberListProps {
  members: MemberRow[];
  total: number;
  page: number;
  pageSize: number;
  loading?: boolean;
  onPageChange: (page: number) => void;
  onEdit?: (member: MemberRow) => void;
  onDelete?: (member: MemberRow) => void;
  /** 是否只读模式（无编辑/删除按钮） */
  readOnly?: boolean;
}

function genderLabel(g: "male" | "female" | "other"): string {
  return g === "male" ? "男" : g === "female" ? "女" : "其他";
}

function formatYears(member: MemberRow): string {
  const birth = member.birth_year;
  const death = member.is_alive ? null : member.death_year;
  if (!birth && !death) return "未详";
  if (birth && death) return `${birth} - ${death}`;
  if (birth) return member.is_alive ? `${birth} - 至今` : `${birth} - ?`;
  return `? - ${death}`;
}

export function MemberList({
  members,
  total,
  page,
  pageSize,
  loading,
  onPageChange,
  onEdit,
  onDelete,
  readOnly,
}: MemberListProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-muted-foreground">
        <span className="animate-pulse">加载中...</span>
      </div>
    );
  }

  if (members.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
        <UsersIcon className="h-12 w-12 mb-3 opacity-30" />
        <p className="font-serif text-lg">暂无成员记录</p>
        <p className="text-sm mt-1">点击右上角「新增成员」开始记录</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* 桌面端表格 */}
      <div className="hidden md:block paper-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12 text-center">头像</TableHead>
              <TableHead>姓名</TableHead>
              <TableHead className="w-20">字辈</TableHead>
              <TableHead className="w-20">世代</TableHead>
              <TableHead className="w-16">性别</TableHead>
              <TableHead>生卒</TableHead>
              <TableHead>居住地</TableHead>
              <TableHead>官职/功名</TableHead>
              <TableHead className="w-32 text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.map((m) => (
              <TableRow key={m.id}>
                <TableCell className="text-center">
                  {m.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={m.avatar_url}
                      alt={m.name}
                      className="h-10 w-10 rounded-full object-cover mx-auto border border-border"
                    />
                  ) : (
                    <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center font-serif text-primary mx-auto">
                      {m.name.charAt(0)}
                    </div>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/family-tree/${m.id}`}
                      className="font-serif font-medium hover:text-primary"
                    >
                      {m.name}
                    </Link>
                    {m.is_famous && (
                      <Badge variant="gold" className="text-[10px]">
                        名人
                      </Badge>
                    )}
                    {!m.is_alive && (
                      <Badge variant="outline" className="text-[10px]">
                        已故
                      </Badge>
                    )}
                  </div>
                  {m.courtesy_name && (
                    <span className="text-xs text-muted-foreground">
                      字：{m.courtesy_name}
                    </span>
                  )}
                </TableCell>
                <TableCell>
                  {m.generation_char ? (
                    <span className="font-serif text-primary">
                      {m.generation_char}
                    </span>
                  ) : (
                    <span className="text-muted-foreground text-xs">—</span>
                  )}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {generationToChinese(m.generation)}
                </TableCell>
                <TableCell className="text-sm">{genderLabel(m.gender)}</TableCell>
                <TableCell className="text-sm font-mono">
                  {formatYears(m)}
                </TableCell>
                <TableCell className="text-sm">
                  {m.residence || (
                    <span className="text-muted-foreground text-xs">—</span>
                  )}
                </TableCell>
                <TableCell className="text-sm">
                  {m.official_title ? (
                    <Badge variant="bronze" className="text-[10px]">
                      {m.official_title}
                    </Badge>
                  ) : (
                    <span className="text-muted-foreground text-xs">—</span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onEdit?.(m)}
                      aria-label="编辑"
                      className="h-8 w-8"
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    {!readOnly && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onDelete?.(m)}
                        aria-label="删除"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* 移动端卡片列表 */}
      <div className="md:hidden space-y-3">
        {members.map((m) => (
          <div key={m.id} className="paper-card p-4">
            <div className="flex items-start gap-3">
              {m.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={m.avatar_url}
                  alt={m.name}
                  className="h-12 w-12 rounded-full object-cover border border-border"
                />
              ) : (
                <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center font-serif text-primary">
                  {m.name.charAt(0)}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <Link
                    href={`/family-tree/${m.id}`}
                    className="font-serif font-medium hover:text-primary"
                  >
                    {m.name}
                  </Link>
                  {m.generation_char && (
                    <Badge variant="vermilion" className="text-[10px]">
                      {m.generation_char}
                    </Badge>
                  )}
                  {m.is_famous && (
                    <Badge variant="gold" className="text-[10px]">
                      名人
                    </Badge>
                  )}
                </div>
                <div className="text-xs text-muted-foreground mt-1 space-y-0.5">
                  <div>
                    {genderLabel(m.gender)} · {formatYears(m)}
                  </div>
                  {m.courtesy_name && <div>字：{m.courtesy_name}</div>}
                  {m.official_title && (
                    <div className="text-bronze">{m.official_title}</div>
                  )}
                  {m.residence && <div>居住：{m.residence}</div>}
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onEdit?.(m)}
                  className="h-8 w-8"
                  aria-label="编辑"
                >
                  <Edit2 className="h-4 w-4" />
                </Button>
                {!readOnly && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onDelete?.(m)}
                    className="h-8 w-8 text-destructive"
                    aria-label="删除"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 分页 */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-sm text-muted-foreground">
            共 <span className="font-medium text-foreground">{total}</span> 位成员 ·
            第 {page} / {totalPages} 页
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
              上一页
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              下一页
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
