// 最短路径查找（BFS）
// 用于 3D 关系网自动巡游：找到两个成员之间的最短关系路径

import type { Database } from "@/types/database";

type RelationRow = Database["public"]["Tables"]["relations"]["Row"];

/**
 * 构建邻接表（无向图，所有关系类型都视为双向连通）
 */
function buildAdjacencyList(
  relations: RelationRow[]
): Map<string, string[]> {
  const adj = new Map<string, string[]>();

  for (const r of relations) {
    // from → to
    if (!adj.has(r.from_member_id)) {
      adj.set(r.from_member_id, []);
    }
    adj.get(r.from_member_id)!.push(r.to_member_id);

    // to → from（无向）
    if (!adj.has(r.to_member_id)) {
      adj.set(r.to_member_id, []);
    }
    adj.get(r.to_member_id)!.push(r.from_member_id);
  }

  return adj;
}

/**
 * BFS 查找从 startId 到 endId 的最短路径
 *
 * @param startId 起始成员 ID
 * @param endId 目标成员 ID
 * @param relations 家族所有关系数据
 * @returns 路径上的成员 ID 数组（从起始到目标），若不存在返回空数组
 */
export function findShortestPath(
  startId: string,
  endId: string,
  relations: RelationRow[]
): string[] {
  if (startId === endId) return [startId];

  const adj = buildAdjacencyList(relations);

  if (!adj.has(startId) || !adj.has(endId)) {
    return [];
  }

  const visited = new Set<string>([startId]);
  const queue: { id: string; path: string[] }[] = [
    { id: startId, path: [startId] },
  ];

  while (queue.length > 0) {
    const { id, path } = queue.shift()!;
    const neighbors = adj.get(id) ?? [];

    for (const nextId of neighbors) {
      if (nextId === endId) {
        return [...path, endId];
      }
      if (!visited.has(nextId)) {
        visited.add(nextId);
        queue.push({ id: nextId, path: [...path, nextId] });
      }
    }
  }

  return []; // 未找到路径
}

/**
 * 检查两个成员之间是否存在路径
 */
export function hasPath(
  startId: string,
  endId: string,
  relations: RelationRow[]
): boolean {
  return findShortestPath(startId, endId, relations).length > 0;
}
