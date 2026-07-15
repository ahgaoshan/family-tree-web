// Slate.js 配置：自定义元素类型、序列化、纯文本提取

import type { Descendant } from "slate";

// ============== 类型定义 ==============

export type CustomElementType =
  | "paragraph"
  | "heading-one"
  | "heading-two"
  | "heading-three"
  | "block-quote"
  | "numbered-list"
  | "bulleted-list"
  | "list-item";

export interface CustomElement {
  type: CustomElementType;
  children: CustomNode[];
  [key: string]: unknown;
}

export interface CustomText {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  [key: string]: unknown;
}

export type CustomNode = CustomElement | CustomText;

declare module "slate" {
  interface CustomTypes {
    Editor: import("slate").BaseEditor & import("slate-react").ReactEditor;
    Element: CustomElement;
    Text: CustomText;
  }
}

// ============== 序列化 ==============

/**
 * Slate JSON → HTML 字符串
 * 用于预览和打印
 */
export function serializeToHtml(nodes: CustomNode[]): string {
  return nodes.map(serializeNodeToHtml).join("");
}

function serializeNodeToHtml(node: CustomNode): string {
  if ("text" in node) {
    let text = escapeHtml(node.text as string);
    if (node.bold) text = `<strong>${text}</strong>`;
    if (node.italic) text = `<em>${text}</em>`;
    if (node.underline) text = `<u>${text}</u>`;
    return text;
  }
  const children = node.children.map(serializeNodeToHtml).join("");
  switch (node.type) {
    case "heading-one":
      return `<h1>${children}</h1>`;
    case "heading-two":
      return `<h2>${children}</h2>`;
    case "heading-three":
      return `<h3>${children}</h3>`;
    case "block-quote":
      return `<blockquote>${children}</blockquote>`;
    case "numbered-list":
      return `<ol>${children}</ol>`;
    case "bulleted-list":
      return `<ul>${children}</ul>`;
    case "list-item":
      return `<li>${children}</li>`;
    default:
      return `<p>${children}</p>`;
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * Slate JSON → 纯文本（用于全文搜索 biography_plain）
 */
export function serializeToPlain(nodes: CustomNode[]): string {
  return nodes.map(serializeNodeToPlain).join("").trim();
}

function serializeNodeToPlain(node: CustomNode): string {
  if ("text" in node) {
    return node.text as string;
  }
  const children = node.children.map(serializeNodeToPlain).join("");
  // 在块级元素后添加换行
  if (
    node.type === "paragraph" ||
    node.type === "heading-one" ||
    node.type === "heading-two" ||
    node.type === "heading-three" ||
    node.type === "block-quote"
  ) {
    return children + "\n";
  }
  if (node.type === "list-item") {
    return "• " + children + "\n";
  }
  return children;
}

// ============== 反序列化 ==============

/**
 * 从 JSONB 字段加载 Slate 内容
 * 若字段为空或格式无效，返回默认空段落
 */
export function deserializeFromJson(raw: unknown): CustomNode[] {
  if (Array.isArray(raw) && raw.length > 0) {
    return raw as CustomNode[];
  }
  return [
    {
      type: "paragraph",
      children: [{ text: "" }],
    },
  ];
}

/**
 * 从纯文本创建 Slate 内容（按换行分段）
 */
export function deserializeFromPlain(text: string | null | undefined): CustomNode[] {
  if (!text) {
    return [{ type: "paragraph", children: [{ text: "" }] }];
  }
  return text.split(/\n+/).map((line) => ({
    type: "paragraph" as const,
    children: [{ text: line }],
  }));
}

// ============== 默认值 ==============

export const EMPTY_CONTENT: CustomNode[] = [
  {
    type: "paragraph",
    children: [{ text: "" }],
  },
];
