"use client";

import * as React from "react";
import { Editor, Transforms, Node, Text } from "slate";
import {
  Bold,
  Italic,
  Underline,
  Heading1,
  Heading2,
  Heading3,
  Quote,
  List,
  ListOrdered,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { CustomElementType, CustomNode } from "./slate-config";

interface ToolbarProps {
  editor: Editor;
}

interface ToolbarButtonProps {
  icon: React.ReactNode;
  label: string;
  isActive?: boolean;
  onClick: () => void;
}

function ToolbarButton({ icon, label, isActive, onClick }: ToolbarButtonProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn("h-8 w-8", isActive && "bg-accent text-accent-foreground")}
      onClick={onClick}
      aria-label={label}
      title={label}
      onMouseDown={(e) => e.preventDefault()}
    >
      {icon}
    </Button>
  );
}

const BLOCK_TYPES: {
  type: CustomElementType;
  icon: React.ReactNode;
  label: string;
}[] = [
  { type: "heading-one", icon: <Heading1 className="h-4 w-4" />, label: "标题一" },
  { type: "heading-two", icon: <Heading2 className="h-4 w-4" />, label: "标题二" },
  { type: "heading-three", icon: <Heading3 className="h-4 w-4" />, label: "标题三" },
  { type: "block-quote", icon: <Quote className="h-4 w-4" />, label: "引用" },
  { type: "numbered-list", icon: <ListOrdered className="h-4 w-4" />, label: "有序列表" },
  { type: "bulleted-list", icon: <List className="h-4 w-4" />, label: "无序列表" },
];

function isBlockActive(editor: Editor, type: CustomElementType): boolean {
  const [match] = Editor.nodes(editor, {
    match: (n) => !Editor.isEditor(n) && "type" in n && (n as { type: unknown }).type === type,
  });
  return !!match;
}

function isMarkActive(editor: Editor, mark: "bold" | "italic" | "underline"): boolean {
  const marks = Editor.marks(editor);
  return marks ? marks[mark] === true : false;
}

export function Toolbar({ editor }: ToolbarProps) {
  const toggleMark = (mark: "bold" | "italic" | "underline") => {
    const isActive = isMarkActive(editor, mark);
    if (isActive) {
      Editor.removeMark(editor, mark);
    } else {
      Editor.addMark(editor, mark, true);
    }
  };

  const toggleBlock = (type: CustomElementType) => {
    const isActive = isBlockActive(editor, type);
    const isList = type === "numbered-list" || type === "bulleted-list";

    // 切换列表时，先取消现有列表包裹
    if (isList) {
      Transforms.unwrapNodes(editor, {
        match: (n) => {
          if (Editor.isEditor(n) || !("type" in n)) return false;
          const t = (n as { type: unknown }).type;
          return t === "numbered-list" || t === "bulleted-list";
        },
        split: true,
      });
    }

    Transforms.setNodes(editor, {
      type: isActive ? "paragraph" : isList ? "list-item" : type,
    });

    if (!isActive && isList) {
      const block = { type, children: [] };
      Transforms.wrapNodes(editor, block, { split: true });
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-1 p-2 border border-border border-b-0 rounded-t-md bg-muted/30">
      <ToolbarButton
        icon={<Bold className="h-4 w-4" />}
        label="加粗"
        isActive={isMarkActive(editor, "bold")}
        onClick={() => toggleMark("bold")}
      />
      <ToolbarButton
        icon={<Italic className="h-4 w-4" />}
        label="斜体"
        isActive={isMarkActive(editor, "italic")}
        onClick={() => toggleMark("italic")}
      />
      <ToolbarButton
        icon={<Underline className="h-4 w-4" />}
        label="下划线"
        isActive={isMarkActive(editor, "underline")}
        onClick={() => toggleMark("underline")}
      />
      <div className="w-px h-6 bg-border mx-1" />
      {BLOCK_TYPES.map((b) => (
        <ToolbarButton
          key={b.type}
          icon={b.icon}
          label={b.label}
          isActive={isBlockActive(editor, b.type)}
          onClick={() => toggleBlock(b.type)}
        />
      ))}
    </div>
  );
}

// 用于类型收窄的辅助函数（导出供其他模块使用）
export function isCustomElement(node: unknown): node is {
  type: CustomElementType;
  children: CustomNode[];
} {
  return (
    typeof node === "object" &&
    node !== null &&
    "type" in node &&
    "children" in node
  );
}

export function isCustomText(node: unknown): node is Text & {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
} {
  return typeof node === "object" && node !== null && "text" in node;
}
