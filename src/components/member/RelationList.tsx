"use client";

import * as React from "react";
import Link from "next/link";
import { Plus, Trash2, Heart, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RelationForm } from "@/components/member/RelationForm";
import { RELATION_LABELS } from "@/lib/relations/bidirectional";
import { buildReverseRelations } from "@/lib/relations/bidirectional";
import {
  createRelation,
  deleteRelation,
  listMemberRelations,
} from "@/lib/supabase/queries";
import type { Database } from "@/types/database";

type MemberRow = Database["public"]["Tables"]["members"]["Row"];
type RelationRow = Database["public"]["Tables"]["relations"]["Row"];
type RelationType = RelationRow["relation_type"];

interface RelationListProps {
  /** 当前成员 */
  member: MemberRow;
  /** 家族 ID */
  familyId: string;
  /** 家族所有成员（用于查找对方姓名） */
  familyMembers: MemberRow[];
  /** 是否可编辑 */
  canEdit?: boolean;
  /** 关系变更后回调（通知父组件刷新） */
  onChanged?: () => void;
}

// 关系分组规则
const RELATION_GROUPS: {
  title: string;
  types: RelationType[];
  /** 当前成员是对方的什么关系（from → to 含义） */
  direction: "outgoing" | "incoming";
}[] = [
  { title: "父母", types: ["father", "mother", "adoptive_father", "adoptive_mother"], direction: "incoming" },
  { title: "配偶", types: ["spouse"], direction: "outgoing" },
  { title: "子女", types: ["son", "daughter", "adopted"], direction: "outgoing" },
  { title: "兄弟姐妹", types: ["brother", "sister"], direction: "outgoing" },
];

export function RelationList({
  member,
  familyId,
  familyMembers,
  canEdit = false,
  onChanged,
}: RelationListProps) {
  const [relations, setRelations] = React.useState<RelationRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [formOpen, setFormOpen] = React.useState(false);

  // 当前成员作为 from 的 to_member_ids（用于排除已存在的对方）
  const existingToIds = React.useMemo(
    () =>
      relations
        .filter((r) => r.from_member_id === member.id)
        .map((r) => r.to_member_id),
    [relations, member.id]
  );

  const memberMap = React.useMemo(() => {
    const map = new Map<string, MemberRow>();
    familyMembers.forEach((m) => map.set(m.id, m));
    return map;
  }, [familyMembers]);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listMemberRelations(member.id);
      setRelations(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "加载关系失败");
    } finally {
      setLoading(false);
    }
  }, [member.id]);

  React.useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (values: {
    to_member_id: string;
    relation_type: RelationType;
    marriage_year: number | null;
    marriage_year_display: string | null;
    is_primary: boolean;
    notes: string | null;
  }) => {
    const toMember = memberMap.get(values.to_member_id);
    if (!toMember) throw new Error("对方成员不存在");

    // 创建正向关系
    await createRelation({
      family_id: familyId,
      from_member_id: member.id,
      to_member_id: values.to_member_id,
      relation_type: values.relation_type,
      marriage_year: values.marriage_year,
      marriage_year_display: values.marriage_year_display,
      is_primary: values.is_primary,
      notes: values.notes,
    });

    // 创建反向关系（自动）
    const reverseRelations = buildReverseRelations(
      {
        family_id: familyId,
        from_member_id: member.id,
        to_member_id: values.to_member_id,
        relation_type: values.relation_type,
        marriage_year: values.marriage_year,
        marriage_year_display: values.marriage_year_display,
        is_primary: values.is_primary,
        notes: values.notes,
      },
      member,
      toMember
    );
    for (const r of reverseRelations) {
      await createRelation(r);
    }

    setFormOpen(false);
    await load();
    onChanged?.();
  };

  const handleDelete = async (relation: RelationRow) => {
    if (!confirm("确定删除此关系？反向关系也会一并删除。")) return;
    try {
      // 删除正向关系
      await deleteRelation(relation.id);
      // 删除反向关系（如果存在）
      const reverse = relations.find(
        (r) =>
          r.from_member_id === relation.to_member_id &&
          r.to_member_id === relation.from_member_id
      );
      if (reverse) {
        await deleteRelation(reverse.id);
      }
      await load();
      onChanged?.();
    } catch (e) {
      alert(e instanceof Error ? e.message : "删除失败");
    }
  };

  // 按分组整理关系
  const groupedRelations = React.useMemo(() => {
    return RELATION_GROUPS.map((group) => {
      const items = relations
        .filter((r) => {
          // outgoing: 当前成员是 from，关系类型在组中
          // incoming: 当前成员是 to，关系类型在组中
          if (group.direction === "outgoing") {
            return (
              r.from_member_id === member.id &&
              group.types.includes(r.relation_type)
            );
          }
          return (
            r.to_member_id === member.id &&
            group.types.includes(r.relation_type)
          );
        })
        .map((r) => {
          // 对方成员 ID
          const otherId =
            group.direction === "outgoing" ? r.to_member_id : r.from_member_id;
          const other = memberMap.get(otherId);
          return { relation: r, other, otherId };
        });
      return { ...group, items };
    });
  }, [relations, member.id, memberMap]);

  if (loading) {
    return (
      <div className="py-6 text-center text-muted-foreground animate-pulse">
        加载关系中...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-serif text-lg flex items-center gap-2">
          <Users className="h-5 w-5 text-primary" />
          亲属关系
        </h3>
        {canEdit && (
          <Button size="sm" onClick={() => setFormOpen(true)}>
            <Plus className="h-4 w-4 mr-1" />
            添加关系
          </Button>
        )}
      </div>

      {relations.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <Heart className="h-10 w-10 mx-auto mb-2 opacity-30" />
          <p className="text-sm">尚未建立任何亲属关系</p>
          {canEdit && (
            <p className="text-xs mt-1">点击「添加关系」开始记录</p>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {groupedRelations.map((group) => {
            if (group.items.length === 0) return null;
            return (
              <div
                key={group.title}
                className="paper-card p-4 border border-border"
              >
                <h4 className="font-serif text-sm text-muted-foreground mb-2 pb-1 border-b border-border">
                  {group.title}（{group.items.length}）
                </h4>
                <ul className="space-y-2">
                  {group.items.map(({ relation, other, otherId }) => (
                    <li
                      key={relation.id}
                      className="flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <Badge
                          variant={
                            group.title === "配偶" ? "vermilion" : "outline"
                          }
                          className="text-[10px] shrink-0"
                        >
                          {RELATION_LABELS[relation.relation_type]}
                        </Badge>
                        {other ? (
                          <Link
                            href={`/family-tree/${other.id}`}
                            className="font-serif text-sm hover:text-primary truncate"
                          >
                            {other.name}
                            {other.courtesy_name && (
                              <span className="text-xs text-muted-foreground ml-1">
                                字 {other.courtesy_name}
                              </span>
                            )}
                          </Link>
                        ) : (
                          <span className="text-sm text-muted-foreground italic">
                            已删除成员
                          </span>
                        )}
                        {relation.marriage_year_display && (
                          <span className="text-xs text-muted-foreground">
                            · {relation.marriage_year_display}
                          </span>
                        )}
                        {group.title === "配偶" &&
                          !relation.is_primary && (
                            <Badge variant="secondary" className="text-[10px]">
                              续弦
                            </Badge>
                          )}
                        {relation.notes && (
                          <span className="text-xs text-muted-foreground italic">
                            · {relation.notes}
                          </span>
                        )}
                      </div>
                      {canEdit && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 shrink-0 text-destructive"
                          onClick={() => handleDelete(relation)}
                          aria-label="删除关系"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}

      {/* 添加关系弹窗 */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>添加亲属关系</DialogTitle>
            <DialogDescription>
              为 <span className="font-serif">{member.name}</span> 添加亲属关系，反向关系将自动创建
            </DialogDescription>
          </DialogHeader>
          <RelationForm
            currentMember={member}
            familyMembers={familyMembers}
            excludeMemberIds={existingToIds}
            onSubmit={handleCreate}
            onCancel={() => setFormOpen(false)}
            submitLabel="创建关系"
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
