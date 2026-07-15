// 子孙路径查找（金扇繁衍）
// 给定一个成员 ID，BFS 查找其所有子孙

import type { Database } from "@/types/database";

type RelationRow = Database["public"]["Tables"]["relations"]["Row"];

const CHILD_RELATION_TYPES = ["son", "daughter", "adopted"];

/**
 * 查找指定成员的所有子孙 ID（包括间接子孙）
 *
 * 算法：BFS 层层向下查找
 * - relations 中 from_member_id === memberId 且 relation_type 为子/女类型
 * - to_member_id 即为子/女
 *
 * @param memberId 起始成员 ID
 * @param relations 家族所有关系数据
 * @returns 子孙 ID 集合（不含起始成员自身）
 */
export function findDescendantIds(
  memberId: string,
  relations: RelationRow[]
): Set<string> {
  const descendants = new Set<string>();
  const queue: string[] = [memberId];
  const visited = new Set<string>([memberId]);

  while (queue.length > 0) {
    const currentId = queue.shift()!;

    // 找到当前成员的所有子/女关系
    const childRelations = relations.filter(
      (r) =>
        r.from_member_id === currentId &&
        CHILD_RELATION_TYPES.includes(r.relation_type)
    );

    for (const rel of childRelations) {
      const childId = rel.to_member_id;
      if (!visited.has(childId)) {
        visited.add(childId);
        descendants.add(childId);
        queue.push(childId);
      }
    }
  }

  return descendants;
}

/**
 * 获取子孙路径上所有相关的关系 ID
 * 用于高亮金色扇形展开连线
 *
 * @param memberId 起始成员 ID
 * @param relations 家族所有关系数据
 * @returns 需要高亮的关系 ID 集合
 */
export function getDescendantRelationIds(
  memberId: string,
  relations: RelationRow[]
): Set<string> {
  const descendantIds = findDescendantIds(memberId, relations);
  const allIds = new Set<string>([memberId, ...descendantIds]);

  return new Set(
    relations
      .filter(
        (r) =>
          CHILD_RELATION_TYPES.includes(r.relation_type) &&
          allIds.has(r.from_member_id) &&
          allIds.has(r.to_member_id)
      )
      .map((r) => r.id)
  );
}

/**
 * 按世代分组子孙（用于扇形展开布局）
 *
 * @param memberId 起始成员 ID
 * @param relations 家族所有关系数据
 * @returns Map<generation, memberIds[]> 按世代分组的子孙
 */
export function groupDescendantsByGeneration(
  memberId: string,
  relations: RelationRow[],
  members: { id: string; generation: number | null }[]
): Map<number, string[]> {
  const descendantIds = findDescendantIds(memberId, relations);
  const memberGenMap = new Map<string, number | null>();
  members.forEach((m) => memberGenMap.set(m.id, m.generation));

  const grouped = new Map<number, string[]>();
  const startGen = memberGenMap.get(memberId) ?? 1;

  // 起始成员
  const startList = grouped.get(startGen) ?? [];
  startList.push(memberId);
  grouped.set(startGen, startList);

  // 子孙按世代分组
  for (const id of descendantIds) {
    const gen = memberGenMap.get(id) ?? startGen + 1;
    const list = grouped.get(gen) ?? [];
    list.push(id);
    grouped.set(gen, list);
  }

  return grouped;
}
