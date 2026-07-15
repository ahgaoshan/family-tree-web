// Dagre 自动布局封装
// 将成员+关系数据转换为 Dagre 布局节点和边

import dagre from "dagre";
import type { Node, Edge } from "@xyflow/react";

import type { Database } from "@/types/database";

type MemberRow = Database["public"]["Tables"]["members"]["Row"];
type RelationRow = Database["public"]["Tables"]["relations"]["Row"];

// 节点尺寸
const NODE_WIDTH = 180;
const NODE_HEIGHT = 100;

export interface LayoutOptions {
  direction?: "TB" | "LR"; // TB=从上到下, LR=从左到右
  nodeWidth?: number;
  nodeHeight?: number;
  rankSep?: number; // 层间距
  nodeSep?: number; // 节点间距
}

export interface LayoutResult {
  nodes: Node[];
  edges: Edge[];
  width: number;
  height: number;
}

/**
 * 关系类型 → 边样式
 */
function getEdgeStyle(relationType: string): { color: string; label?: string; style?: string } {
  switch (relationType) {
    case "father":
    case "mother":
    case "adoptive_father":
    case "adoptive_mother":
      return { color: "#2D5016", label: "" }; // 松柏绿
    case "son":
    case "daughter":
    case "adopted":
      return { color: "#2D5016", label: "" };
    case "spouse":
      return { color: "#8B2500", label: "婚", style: "dashed" }; // 朱红虚线
    case "brother":
    case "sister":
      return { color: "#B87333", label: "", style: "dotted" }; // 古铜点线
    default:
      return { color: "#999", label: "" };
  }
}

/**
 * 使用 Dagre 计算节点布局
 *
 * @param members 家族所有成员
 * @param relations 家族所有关系
 * @param options 布局选项
 * @returns 包含位置信息的节点和边
 */
export function computeDagreLayout(
  members: MemberRow[],
  relations: RelationRow[],
  options: LayoutOptions = {}
): LayoutResult {
  const {
    direction = "TB",
    nodeWidth = NODE_WIDTH,
    nodeHeight = NODE_HEIGHT,
    rankSep = 120,
    nodeSep = 50,
  } = options;

  // 创建 Dagre 图
  const g = new dagre.graphlib.Graph();
  g.setGraph({
    rankdir: direction,
    ranksep: rankSep,
    nodesep: nodeSep,
    marginx: 40,
    marginy: 40,
  });
  g.setDefaultEdgeLabel(() => ({}));

  // 添加节点
  members.forEach((m) => {
    g.setNode(m.id, { width: nodeWidth, height: nodeHeight });
  });

  // 添加边（仅父子关系用于层级布局，配偶关系单独处理）
  const layoutEdges: { from: string; to: string; type: string }[] = [];
  relations.forEach((r) => {
    // 父母 → 子女：用于 Dagre 层级布局
    if (["father", "mother", "adoptive_father", "adoptive_mother"].includes(r.relation_type)) {
      // from 是父/母，to 是子/女
      // Dagre TB 方向：父在上，子在下
      g.setEdge(r.from_member_id, r.to_member_id);
      layoutEdges.push({ from: r.from_member_id, to: r.to_member_id, type: r.relation_type });
    }
    // 配偶关系不参与 Dagre 布局，但会作为边添加
    else if (r.relation_type === "spouse") {
      layoutEdges.push({ from: r.from_member_id, to: r.to_member_id, type: "spouse" });
    }
    // 兄弟姐妹关系也作为边添加
    else if (["brother", "sister"].includes(r.relation_type)) {
      layoutEdges.push({ from: r.from_member_id, to: r.to_member_id, type: r.relation_type });
    }
  });

  // 执行布局计算
  dagre.layout(g);

  // 转换为 @xyflow/react 节点格式
  const nodes: Node[] = members.map((m) => {
    const node = g.node(m.id);
    return {
      id: m.id,
      type: "treeNode",
      position: {
        x: node.x - nodeWidth / 2,
        y: node.y - nodeHeight / 2,
      },
      data: {
        member: m,
        width: nodeWidth,
        height: nodeHeight,
      },
    };
  });

  // 转换为 @xyflow/react 边格式
  const edges: Edge[] = layoutEdges.map((e, idx) => {
    const style = getEdgeStyle(e.type);
    return {
      id: `edge-${idx}-${e.from}-${e.to}`,
      source: e.from,
      target: e.to,
      type: e.type === "spouse" ? "straight" : "smoothstep",
      animated: false,
      label: style.label || undefined,
      style: {
        stroke: style.color,
        strokeWidth: e.type === "spouse" ? 2 : 1.5,
        strokeDasharray: style.style === "dashed" ? "5,5" : style.style === "dotted" ? "2,4" : undefined,
      },
      data: { relationType: e.type },
    };
  });

  // 计算图的总尺寸
  const graph = g.graph();
  const width = graph.width || 800;
  const height = graph.height || 600;

  return { nodes, edges, width, height };
}

/**
 * 获取最大世代数（用于颜色渐变计算）
 */
export function getMaxGeneration(members: MemberRow[]): number {
  return members.reduce((max, m) => {
    return m.generation != null && m.generation > max ? m.generation : max;
  }, 1);
}
