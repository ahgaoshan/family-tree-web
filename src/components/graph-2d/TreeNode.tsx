"use client";

import * as React from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import Link from "next/link";
import { Star, Heart } from "lucide-react";

import { cn } from "@/lib/utils";
import { getGenerationColor, getGenerationBorderColor, getGenerationTextColor } from "@/lib/tree/generation-colors";
import { formatMemberYears, getGenerationLabel } from "@/lib/tree/tree-data-builder";
import type { Database } from "@/types/database";

type MemberRow = Database["public"]["Tables"]["members"]["Row"];

export interface TreeNodeData {
  member: MemberRow;
  width: number;
  height: number;
  [key: string]: unknown;
}

interface TreeNodeProps extends Omit<NodeProps, "data"> {
  data: TreeNodeData;
  /** 是否在高亮路径上 */
  isHighlighted?: boolean;
  /** 是否处于暗化状态（非高亮节点） */
  isDimmed?: boolean;
  /** 最大世代数（用于颜色渐变） */
  maxGeneration?: number;
  /** 点击回调（金线溯源/金扇繁衍） */
  onNodeClick?: (memberId: string) => void;
}

/**
 * 族谱树节点组件
 * - 松柏绿瀑布式代际渐变色
 * - 配偶直显（通过外部布局并排）
 * - 名人标记、在世标记
 */
export function TreeNode({ data, isHighlighted, isDimmed, maxGeneration = 10, onNodeClick }: TreeNodeProps) {
  const { member } = data;
  const bgColor = getGenerationColor(member.generation, maxGeneration);
  const borderColor = getGenerationBorderColor(member.generation, maxGeneration);
  const textColor = getGenerationTextColor(member.generation, maxGeneration);

  return (
    <div
      className={cn(
        "relative flex flex-col items-center justify-center rounded-md border-2 shadow-md transition-all cursor-pointer",
        isDimmed && "opacity-30",
        isHighlighted && "ring-4 ring-gold ring-opacity-70 scale-105 z-10"
      )}
      style={{
        width: data.width,
        height: data.height,
        backgroundColor: bgColor,
        borderColor: isHighlighted ? "#D4AF37" : borderColor,
        color: textColor,
      }}
      onClick={(e) => {
        e.stopPropagation();
        onNodeClick?.(member.id);
      }}
    >
      {/* 顶部连接点（父辈连入） */}
      <Handle
        type="target"
        position={Position.Top}
        style={{ background: borderColor, width: 8, height: 8 }}
      />

      {/* 头像或姓名首字 */}
      <div className="flex items-center gap-2 mb-1">
        {member.avatar_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={member.avatar_url}
            alt={member.name}
            className="h-8 w-8 rounded-full object-cover border border-current/30"
          />
        ) : (
          <div
            className="h-8 w-8 rounded-full flex items-center justify-center font-serif text-sm border border-current/30"
            style={{ backgroundColor: "rgba(255,255,255,0.2)" }}
          >
            {member.name.charAt(0)}
          </div>
        )}
        <div className="flex flex-col">
          <span className="font-serif font-bold text-sm flex items-center gap-1">
            {member.name}
            {member.is_famous && (
              <Star className="h-3 w-3 fill-current" />
            )}
            {!member.is_alive && (
              <Heart className="h-3 w-3 opacity-60" />
            )}
          </span>
          {member.courtesy_name && (
            <span className="text-[10px] opacity-80">
              字 {member.courtesy_name}
            </span>
          )}
        </div>
      </div>

      {/* 生卒年 */}
      <span className="text-[10px] font-mono opacity-90">
        {formatMemberYears(member)}
      </span>

      {/* 世代标签 */}
      <span className="text-[10px] opacity-70 mt-0.5">
        {getGenerationLabel(member.generation)}
        {member.generation_char && ` · ${member.generation_char}`}
      </span>

      {/* 底部连接点（子辈连出） */}
      <Handle
        type="source"
        position={Position.Bottom}
        style={{ background: borderColor, width: 8, height: 8 }}
      />

      {/* 右侧连接点（配偶连线） */}
      <Handle
        id="spouse"
        type="source"
        position={Position.Right}
        style={{ background: "#8B2500", width: 6, height: 6 }}
      />
    </div>
  );
}
