"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { Play, Pause, Square } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { findShortestPath } from "@/lib/graph-3d/shortest-path";
import { cameraFlight } from "@/lib/graph-3d/camera-flight";
import type { Database } from "@/types/database";

type MemberRow = Database["public"]["Tables"]["members"]["Row"];
type RelationRow = Database["public"]["Tables"]["relations"]["Row"];

// 动态导入 react-force-graph-3d（仅在客户端运行）
const ForceGraph3D = dynamic(() => import("react-force-graph-3d"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-full">
      <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
    </div>
  ),
});

interface ForceGraph3DWrapperProps {
  members: MemberRow[];
  relations: RelationRow[];
}

interface GraphNode3D {
  id: string;
  name: string;
  courtesy_name?: string | null;
  generation?: number | null;
  generation_char?: string | null;
  gender: string;
  birth_year?: number | null;
  death_year?: number | null;
  is_alive: boolean;
  is_famous: boolean;
  color: string;
  size?: number;
  x?: number;
  y?: number;
  z?: number;
}

interface GraphLink3D {
  source: string | GraphNode3D;
  target: string | GraphNode3D;
  color?: string;
  label?: string;
}

type FlightState = "idle" | "playing" | "paused";

export function ForceGraph3DWrapper({ members, relations }: ForceGraph3DWrapperProps) {
  const graphRef = React.useRef<any>(null);
  const cancelFlightRef = React.useRef<(() => void) | null>(null);

  const [startMemberId, setStartMemberId] = React.useState<string>("");
  const [endMemberId, setEndMemberId] = React.useState<string>("");
  const [flightState, setFlightState] = React.useState<FlightState>("idle");
  const [flightSpeed, setFlightSpeed] = React.useState<number>(1);
  const [hoveredNode, setHoveredNode] = React.useState<GraphNode3D | null>(null);
  const [selectedPath, setSelectedPath] = React.useState<string[]>([]);

  // 构建图数据
  const graphData = React.useMemo(() => {
    const nodes: GraphNode3D[] = members.map((m) => ({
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
      color: m.is_famous
        ? "#D4AF37"
        : m.is_alive
        ? "#FF6B6B"
        : "#F5F0E8",
      size: m.is_famous ? 8 : m.is_alive ? 6 : 4,
    }));

    const links: GraphLink3D[] = relations.map((r) => {
      let color = "#999999";
      let label = "关系";
      if (["father", "mother", "adoptive_father", "adoptive_mother", "son", "daughter", "adopted"].includes(r.relation_type)) {
        color = "#2D5016";
        label = "亲子";
      } else if (r.relation_type === "spouse") {
        color = "#8B2500";
        label = "配偶";
      } else if (["brother", "sister"].includes(r.relation_type)) {
        color = "#B87333";
        label = "兄妹";
      }
      return {
        source: r.from_member_id,
        target: r.to_member_id,
        color,
        label,
      };
    });

    return { nodes, links };
  }, [members, relations]);

  // 节点标签
  const nodeLabel = React.useCallback((node: any) => {
    const n = node as GraphNode3D;
    let html = `<div style="background:rgba(26,26,46,0.9);color:#F5F0E8;padding:8px 12px;border-radius:4px;font-family:serif;border:1px solid #D4AF37;">`;
    html += `<div style="font-weight:bold;font-size:14px;">${n.name}</div>`;
    if (n.courtesy_name) html += `<div style="font-size:12px;opacity:0.8;">字 ${n.courtesy_name}</div>`;
    if (n.generation) html += `<div style="font-size:11px;opacity:0.7;">第${n.generation}世${n.generation_char ? ` · ${n.generation_char}字辈` : ""}</div>`;
    if (n.birth_year) {
      html += `<div style="font-size:11px;opacity:0.7;">${n.birth_year}${n.death_year ? `–${n.death_year}` : n.is_alive ? "–至今" : "–?"}</div>`;
    }
    if (n.is_famous) html += `<div style="color:#D4AF37;font-size:11px;">★ 家族名人</div>`;
    html += `</div>`;
    return html;
  }, []);

  // 节点点击
  const handleNodeClick = React.useCallback((node: any) => {
    const n = node as GraphNode3D;
    if (flightState === "idle") {
      if (!startMemberId) {
        setStartMemberId(n.id);
      } else if (!endMemberId && n.id !== startMemberId) {
        setEndMemberId(n.id);
      }
    }
  }, [flightState, startMemberId, endMemberId]);

  // 启动自动巡游
  const startTour = () => {
    if (!startMemberId || !endMemberId || !graphRef.current) return;

    const path = findShortestPath(startMemberId, endMemberId, relations);
    if (path.length === 0) {
      alert("未找到两个成员之间的关系路径");
      return;
    }

    setSelectedPath(path);

    // 获取路径上每个节点的位置
    const pathPoints = path
      .map((id) => graphData.nodes.find((n) => n.id === id))
      .filter((n): n is GraphNode3D => n != null && n.x != null && n.y != null && n.z != null)
      .map((n) => ({
        node: n,
        pos: { x: n.x!, y: n.y!, z: n.z! },
      }));

    if (pathPoints.length === 0) return;

    // 为每个节点生成相机位置（在节点前方一定距离，稍微抬高）
    const cameraPathPoints = pathPoints.map((p) => {
      const distance = 150;
      return {
        cameraPos: {
          x: p.pos.x + distance,
          y: p.pos.y + distance * 0.5,
          z: p.pos.z + distance,
        },
        lookAt: p.pos,
      };
    });

    setFlightState("playing");

    const duration = pathPoints.length * 3000 / flightSpeed;

    cancelFlightRef.current = cameraFlight(
      graphRef.current.camera(),
      graphRef.current.controls(),
      cameraPathPoints,
      duration,
      () => {
        // 每帧更新
      },
      () => {
        // 完成
        setFlightState("idle");
        cancelFlightRef.current = null;
      }
    );
  };

  const pauseTour = () => {
    if (cancelFlightRef.current) {
      cancelFlightRef.current();
      cancelFlightRef.current = null;
    }
    setFlightState("paused");
  };

  const resumeTour = () => {
    // 简化：重新开始
    setFlightState("idle");
    setTimeout(() => startTour(), 100);
  };

  const stopTour = () => {
    if (cancelFlightRef.current) {
      cancelFlightRef.current();
      cancelFlightRef.current = null;
    }
    setFlightState("idle");
    setSelectedPath([]);
  };

  // 初始化时调整相机距离
  React.useEffect(() => {
    if (graphRef.current) {
      const fg = graphRef.current;
      // 节点大小由 size 属性决定
      fg.d3Force("charge").strength(-200);
      setTimeout(() => {
        fg.zoomToFit(400, 100);
      }, 1000);
    }
  }, [graphData]);

  return (
    <div className="relative w-full h-[75vh] border border-border rounded-lg overflow-hidden bg-stone-900">
      {/* 3D 画布 */}
      <ForceGraph3D
        ref={graphRef}
        graphData={graphData}
        nodeLabel={nodeLabel}
        nodeColor="color"
        nodeVal="size"
        nodeOpacity={0.9}
        nodeRelSize={5}
        linkColor="color"
        linkWidth={0.5}
        linkOpacity={0.4}
        linkDirectionalParticles={2}
        linkDirectionalParticleWidth={0.5}
        linkDirectionalParticleSpeed={0.005}
        linkDirectionalParticleColor={() => "#D4AF37"}
        onNodeClick={handleNodeClick}
        onNodeHover={(node: any) => setHoveredNode(node as GraphNode3D | null)}
        backgroundColor="#0a0a0f"
        showNavInfo={false}
        width={800}
        height={600}
      />

      {/* 巡游控制面板 */}
      <div className="absolute top-4 left-4 z-10 bg-background/95 backdrop-blur-sm rounded-md border border-border p-4 shadow-lg w-72 space-y-3">
        <h3 className="font-serif text-sm font-bold text-primary flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-gold" />
          自动巡游
        </h3>

        <div className="space-y-2">
          <Label className="text-xs">起点成员</Label>
          <select
            className="w-full h-8 px-2 text-xs rounded border border-border bg-background"
            value={startMemberId}
            onChange={(e) => setStartMemberId(e.target.value)}
            disabled={flightState !== "idle"}
          >
            <option value="">选择起点...</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}{m.courtesy_name ? ` (字 ${m.courtesy_name})` : ""}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <Label className="text-xs">终点成员</Label>
          <select
            className="w-full h-8 px-2 text-xs rounded border border-border bg-background"
            value={endMemberId}
            onChange={(e) => setEndMemberId(e.target.value)}
            disabled={flightState !== "idle"}
          >
            <option value="">选择终点...</option>
            {members
              .filter((m) => m.id !== startMemberId)
              .map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}{m.courtesy_name ? ` (字 ${m.courtesy_name})` : ""}
                </option>
              ))}
          </select>
        </div>

        <div className="space-y-2">
          <Label className="text-xs">飞行速度: {flightSpeed}x</Label>
          <input
            type="range"
            min="0.5"
            max="3"
            step="0.5"
            value={flightSpeed}
            onChange={(e) => setFlightSpeed(parseFloat(e.target.value))}
            disabled={flightState === "playing"}
            className="w-full"
          />
        </div>

        <div className="flex gap-2">
          {flightState === "idle" && (
            <Button
              size="sm"
              className="flex-1"
              onClick={startTour}
              disabled={!startMemberId || !endMemberId}
            >
              <Play className="h-4 w-4 mr-1" />
              开始巡游
            </Button>
          )}
          {flightState === "playing" && (
            <Button
              size="sm"
              variant="outline"
              className="flex-1"
              onClick={pauseTour}
            >
              <Pause className="h-4 w-4 mr-1" />
              暂停
            </Button>
          )}
          {flightState === "paused" && (
            <Button
              size="sm"
              className="flex-1"
              onClick={resumeTour}
            >
              <Play className="h-4 w-4 mr-1" />
              继续
            </Button>
          )}
          {flightState !== "idle" && (
            <Button
              size="sm"
              variant="destructive"
              onClick={stopTour}
            >
              <Square className="h-4 w-4" />
            </Button>
          )}
        </div>

        {selectedPath.length > 0 && (
          <div className="text-xs text-muted-foreground border-t border-border pt-2">
            <p>路径长度: {selectedPath.length} 个节点</p>
          </div>
        )}
      </div>

      {/* 节点悬浮信息 */}
      {hoveredNode && (
        <div className="absolute bottom-4 right-4 z-10 bg-background/95 backdrop-blur-sm rounded-md border border-border p-3 shadow-lg max-w-xs">
          <p className="font-serif font-bold text-sm text-primary">
            {hoveredNode.name}
          </p>
          {hoveredNode.courtesy_name && (
            <p className="text-xs text-muted-foreground">
              字 {hoveredNode.courtesy_name}
            </p>
          )}
          {hoveredNode.generation && (
            <p className="text-xs text-muted-foreground">
              第 {hoveredNode.generation} 世
              {hoveredNode.generation_char ? ` · ${hoveredNode.generation_char}字辈` : ""}
            </p>
          )}
          {hoveredNode.is_famous && (
            <p className="text-xs text-gold">★ 家族名人</p>
          )}
        </div>
      )}

      {/* 操作提示 */}
      <div className="absolute top-4 right-4 z-10 bg-background/90 backdrop-blur-sm rounded-md border border-border px-3 py-2 text-xs text-muted-foreground shadow-md">
        <p className="mb-1">鼠标拖拽：旋转视角</p>
        <p className="mb-1">滚轮：缩放</p>
        <p>点击节点：选择巡游起止点</p>
      </div>

      {/* 图例 */}
      <div className="absolute bottom-4 left-4 z-10 bg-background/90 backdrop-blur-sm rounded-md border border-border px-3 py-2 text-xs shadow-md">
        <div className="flex items-center gap-2 mb-1">
          <span className="w-3 h-3 rounded-full" style={{ backgroundColor: "#D4AF37" }} />
          家族名人
        </div>
        <div className="flex items-center gap-2 mb-1">
          <span className="w-3 h-3 rounded-full" style={{ backgroundColor: "#FF6B6B" }} />
          在世成员
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full" style={{ backgroundColor: "#F5F0E8" }} />
          已故先人
        </div>
      </div>
    </div>
  );
}
