// 3D 图数据构建器
// 将 members + relations 转换为 react-force-graph-3d 所需的 { nodes, links } 格式

import type { Database } from "@/types/database";

type MemberRow = Database["public"]["Tables"]["members"]["Row"];
type RelationRow = Database["public"]["Tables"]["relations"]["Row"];

export interface GraphNode {
  id: string;
  name: string;
  courtesy_name?: string | null;
  generation?: number | null;
  generation_char?: string | null;
  gender: "male" | "female" | "other";
  birth_year?: number | null;
  death_year?: number | null;
  is_alive: boolean;
  is_famous: boolean;
  avatar_url?: string | null;
  // 星空粒子风格颜色
  color: string;
  // 节点大小
  size?: number;
}

export interface GraphLink {
  source: string;
  target: string;
  relation_type: string;
  color?: string;
  label?: string;
}

export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}

/**
 * 根据成员属性决定节点颜色
 * 星空粒子风格：金色=名人 / 白色=普通 / 红色=在世
 */
function getNodeColor(member: MemberRow): string {
  if (member.is_famous) return "#D4AF37"; // 金色
  if (member.is_alive) return "#FF6B6B"; // 红色（在世）
  return "#F5F0E8"; // 白色（已故）
}

/**
 * 根据成员属性决定节点大小
 */
function getNodeSize(member: MemberRow): number {
  if (member.is_famous) return 8;
  if (member.is_alive) return 6;
  return 4;
}

/**
 * 关系类型 → 边颜色和标签
 */
function getLinkStyle(relationType: string): { color: string; label: string } {
  switch (relationType) {
    case "father":
    case "mother":
    case "adoptive_father":
    case "adoptive_mother":
      return { color: "#2D5016", label: "父母" };
    case "son":
    case "daughter":
    case "adopted":
      return { color: "#2D5016", label: "子女" };
    case "spouse":
      return { color: "#8B2500", label: "配偶" };
    case "brother":
    case "sister":
      return { color: "#B87333", label: "兄妹" };
    default:
      return { color: "#999999", label: "关系" };
  }
}

/**
 * 构建完整的 3D 图数据
 */
export function buildGraphData(
  members: MemberRow[],
  relations: RelationRow[]
): GraphData {
  const nodes: GraphNode[] = members.map((m) => ({
    id: m.id,
    name: m.name,
    courtesy_name: m.courtesy_name,
    generation: m.generation,
    generation_char: m.generation_char,
    gender: m.gender,
    birth_year: m.birth_year,
    death_year: m.death_year,
    is_alive: m.is_alive,
    is_famous: m.is_famous,
    avatar_url: m.avatar_url,
    color: getNodeColor(m),
    size: getNodeSize(m),
  }));

  const links: GraphLink[] = relations.map((r) => {
    const style = getLinkStyle(r.relation_type);
    return {
      source: r.from_member_id,
      target: r.to_member_id,
      relation_type: r.relation_type,
      color: style.color,
      label: style.label,
    };
  });

  return { nodes, links };
}
