// 祖先路径查找（金线溯源）
// 给定一个成员 ID，递归查找其所有祖先（父、母、养父母等）

import type { Database } from "@/types/database";

type RelationRow = Database["public"]["Tables"]["relations"]["Row"];

const PARENT_RELATION_TYPES = ["father", "mother", "adoptive_father", "adoptive_mother"];

/**
 * 查找指定成员的所有祖先 ID（包括间接祖先）
 *
 * 算法：DFS 递归向上查找
 * - relations 中 to_member_id === memberId 且 relation_type 为父/母类型
 * - from_member_id 即为父/母
 *
 * @param memberId 起始成员 ID
 * @param relations 家族所有关系数据
 * @returns 祖先 ID 集合（不含起始成员自身）
 */
export function findAncestorIds(
  memberId: string,
  relations: RelationRow[]
): Set<string> {
  const ancestors = new Set<string>();
  const visited = new Set<string>();

  const traverse = (id: string) => {
    if (visited.has(id)) return;
    visited.add(id);

    // 找到所有指向当前成员的"父/母"关系
    const parentRelations = relations.filter(
      (r) =>
        r.to_member_id === id &&
        PARENT_RELATION_TYPES.includes(r.relation_type)
    );

    for (const rel of parentRelations) {
      const parentId = rel.from_member_id;
      if (!ancestors.has(parentId)) {
        ancestors.add(parentId);
        traverse(parentId);
      }
    }
  };

  traverse(memberId);
  return ancestors;
}

/**
 * 查找从起始成员到指定祖先的路径
 * 用于绘制金色高亮线条
 *
 * @param memberId 起始成员 ID
 * @param ancestorId 目标祖先 ID
 * @param relations 家族所有关系数据
 * @returns 路径上的成员 ID 数组（从起始到祖先），若不存在返回空数组
 */
export function findAncestorPath(
  memberId: string,
  ancestorId: string,
  relations: RelationRow[]
): string[] {
  const path: string[] = [];
  const visited = new Set<string>();

  const dfs = (currentId: string): boolean => {
    if (currentId === ancestorId) {
      path.push(currentId);
      return true;
    }
    if (visited.has(currentId)) return false;
    visited.add(currentId);

    const parentRelations = relations.filter(
      (r) =>
        r.to_member_id === currentId &&
        PARENT_RELATION_TYPES.includes(r.relation_type)
    );

    for (const rel of parentRelations) {
      if (dfs(rel.from_member_id)) {
        path.push(currentId);
        return true;
      }
    }
    return false;
  };

  if (dfs(memberId)) {
    return path.reverse(); // 从起始到祖先
  }
  return [];
}

/**
 * 获取祖先路径上所有相关的关系 ID
 * 用于高亮关系连线
 *
 * @param ancestorIds 祖先 ID 集合（含起始成员）
 * @param relations 家族所有关系数据
 * @returns 需要高亮的关系 ID 集合
 */
export function getAncestorRelationIds(
  memberId: string,
  relations: RelationRow[]
): Set<string> {
  const ancestorIds = findAncestorIds(memberId, relations);
  const allIds = new Set<string>([memberId, ...ancestorIds]);

  return new Set(
    relations
      .filter(
        (r) =>
          PARENT_RELATION_TYPES.includes(r.relation_type) &&
          allIds.has(r.from_member_id) &&
          allIds.has(r.to_member_id)
      )
      .map((r) => r.id)
  );
}
