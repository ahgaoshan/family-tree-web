// 数据 → @xyflow 节点/边 构建器
// 将 Supabase 查询结果转换为 @xyflow/react 所需的节点和边格式

import type { Node, Edge } from "@xyflow/react";

import type { Database } from "@/types/database";
import { computeDagreLayout, getMaxGeneration } from "./dagre-layout";

type MemberRow = Database["public"]["Tables"]["members"]["Row"];
type RelationRow = Database["public"]["Tables"]["relations"]["Row"];

export interface TreeData {
  nodes: Node[];
  edges: Edge[];
  members: MemberRow[];
  relations: RelationRow[];
  maxGeneration: number;
}

/**
 * 构建完整的族谱树数据
 *
 * @param members 家族所有成员
 * @param relations 家族所有关系
 * @returns @xyflow/react 节点和边数据
 */
export function buildTreeData(
  members: MemberRow[],
  relations: RelationRow[]
): TreeData {
  const maxGeneration = getMaxGeneration(members);
  const { nodes, edges } = computeDagreLayout(members, relations, {
    direction: "TB",
  });

  return {
    nodes,
    edges,
    members,
    relations,
    maxGeneration,
  };
}

/**
 * 获取成员的世代标签
 */
export function getGenerationLabel(generation: number | null): string {
  if (generation == null) return "未定";
  if (generation <= 0) return "未定";
  const cn = ["一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];
  if (generation < 10) return `${cn[generation - 1]}世祖`;
  if (generation < 20) return `十${cn[generation - 11] || ""}世祖`;
  return `第${generation}世`;
}

/**
 * 格式化生卒年
 */
export function formatMemberYears(member: MemberRow): string {
  const birth = member.birth_year;
  const death = member.is_alive ? null : member.death_year;
  if (!birth && !death) return "生卒未详";
  if (birth && death) return `${birth}–${death}`;
  if (birth) return member.is_alive ? `${birth}–至今` : `${birth}–?`;
  return `?–${death}`;
}
