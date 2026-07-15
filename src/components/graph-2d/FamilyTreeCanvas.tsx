"use client";

import * as React from "react";
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  useReactFlow,
  type Node,
  type Edge,
  type NodeMouseHandler,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { TreeNode } from "./TreeNode";
import { TreeControls } from "./TreeControls";
import { buildTreeData } from "@/lib/tree/tree-data-builder";
import { findAncestorIds, getAncestorRelationIds } from "@/lib/tree/ancestor-path";
import { findDescendantIds, getDescendantRelationIds } from "@/lib/tree/descendant-path";
import type { Database } from "@/types/database";

type MemberRow = Database["public"]["Tables"]["members"]["Row"];
type RelationRow = Database["public"]["Tables"]["relations"]["Row"];

interface FamilyTreeCanvasProps {
  members: MemberRow[];
  relations: RelationRow[];
}

type HighlightMode = "none" | "ancestor" | "descendant";

// 节点类型定义
const nodeTypes = {
  treeNode: TreeNode,
};

function CanvasInner({ members, relations }: FamilyTreeCanvasProps) {
  const reactFlow = useReactFlow();

  // 构建树数据
  const treeData = React.useMemo(
    () => buildTreeData(members, relations),
    [members, relations]
  );

  // 高亮状态
  const [highlightMode, setHighlightMode] = React.useState<HighlightMode>("none");
  const [highlightMemberId, setHighlightMemberId] = React.useState<string | null>(null);

  const highlightMember = React.useMemo(() => {
    if (!highlightMemberId) return null;
    return members.find((m) => m.id === highlightMemberId) ?? null;
  }, [highlightMemberId, members]);

  // 计算高亮节点 ID 集合
  const highlightIds = React.useMemo(() => {
    if (!highlightMemberId) return new Set<string>();
    if (highlightMode === "ancestor") {
      return new Set([highlightMemberId, ...findAncestorIds(highlightMemberId, relations)]);
    }
    if (highlightMode === "descendant") {
      return new Set([highlightMemberId, ...findDescendantIds(highlightMemberId, relations)]);
    }
    return new Set<string>();
  }, [highlightMemberId, highlightMode, relations]);

  // 计算高亮边 ID 集合
  const highlightEdgeIds = React.useMemo(() => {
    if (!highlightMemberId) return new Set<string>();
    if (highlightMode === "ancestor") {
      return getAncestorRelationIds(highlightMemberId, relations);
    }
    if (highlightMode === "descendant") {
      return getDescendantRelationIds(highlightMemberId, relations);
    }
    return new Set<string>();
  }, [highlightMemberId, highlightMode, relations]);

  // 应用高亮到节点
  const displayNodes: Node[] = React.useMemo(() => {
    if (highlightMode === "none") {
      return treeData.nodes;
    }
    return treeData.nodes.map((node) => ({
      ...node,
      data: {
        ...node.data,
        isHighlighted: highlightIds.has(node.id),
        isDimmed: !highlightIds.has(node.id),
        maxGeneration: treeData.maxGeneration,
        onNodeClick: handleNodeClick,
      },
    }));
  }, [treeData.nodes, highlightMode, highlightIds, treeData.maxGeneration]);

  // 应用高亮到边
  const displayEdges: Edge[] = React.useMemo(() => {
    if (highlightMode === "none") {
      return treeData.edges;
    }
    return treeData.edges.map((edge) => ({
      ...edge,
      animated: highlightEdgeIds.has(edge.id),
      style: {
        ...edge.style,
        stroke: highlightEdgeIds.has(edge.id) ? "#D4AF37" : edge.style?.stroke,
        strokeWidth: highlightEdgeIds.has(edge.id) ? 3 : edge.style?.strokeWidth ?? 1.5,
        opacity: highlightEdgeIds.has(edge.id) ? 1 : 0.2,
      },
    }));
  }, [treeData.edges, highlightMode, highlightEdgeIds]);

  // 节点点击处理：金线溯源（左键）/ 金扇繁衍（右键）
  function handleNodeClick(memberId: string) {
    // 左键单击：切换金线溯源
    if (highlightMode === "ancestor" && highlightMemberId === memberId) {
      setHighlightMode("none");
      setHighlightMemberId(null);
    } else {
      setHighlightMode("ancestor");
      setHighlightMemberId(memberId);
    }
  }

  // 右键：金扇繁衍
  const handleNodeContextMenu: NodeMouseHandler = React.useCallback(
    (event, node) => {
      event.preventDefault();
      const memberId = node.id;
      if (highlightMode === "descendant" && highlightMemberId === memberId) {
        setHighlightMode("none");
        setHighlightMemberId(null);
      } else {
        setHighlightMode("descendant");
        setHighlightMemberId(memberId);
      }
    },
    [highlightMode, highlightMemberId]
  );

  const handleResetHighlight = () => {
    setHighlightMode("none");
    setHighlightMemberId(null);
  };

  const handleZoomIn = () => reactFlow.zoomIn();
  const handleZoomOut = () => reactFlow.zoomOut();
  const handleFitView = () => reactFlow.fitView({ padding: 0.2, duration: 800 });

  // 初始适配视图
  React.useEffect(() => {
    const timer = setTimeout(() => {
      reactFlow.fitView({ padding: 0.2, duration: 600 });
    }, 100);
    return () => clearTimeout(timer);
  }, [reactFlow, treeData]);

  return (
    <div className="relative w-full h-[75vh] border border-border rounded-lg overflow-hidden bg-muted/10">
      <ReactFlow
        nodes={displayNodes}
        edges={displayEdges}
        nodeTypes={nodeTypes}
        onNodeContextMenu={handleNodeContextMenu}
        fitView
        minZoom={0.1}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
      >
        <Background color="#2D5016" gap={20} size={1} />
      </ReactFlow>

      <TreeControls
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onFitView={handleFitView}
        onResetHighlight={handleResetHighlight}
        highlightMode={highlightMode}
        highlightMemberName={highlightMember?.name}
      />

      {/* 操作提示 */}
      <div className="absolute top-4 right-4 z-10 bg-background/90 backdrop-blur-sm rounded-md border border-border px-3 py-2 text-xs text-muted-foreground shadow-md">
        <p className="flex items-center gap-1 mb-1">
          <span className="w-2 h-2 rounded-full bg-gold" />
          左键点击节点：金线溯源
        </p>
        <p className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-gold" />
          右键点击节点：金扇繁衍
        </p>
      </div>
    </div>
  );
}

/**
 * 家族族谱图主画布
 * 包装在 ReactFlowProvider 中
 */
export function FamilyTreeCanvas(props: FamilyTreeCanvasProps) {
  return (
    <ReactFlowProvider>
      <CanvasInner {...props} />
    </ReactFlowProvider>
  );
}
