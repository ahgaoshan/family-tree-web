"use client";

import * as React from "react";
import { createEditor, Descendant } from "slate";
import { Slate, Editable, withReact } from "slate-react";
import { Loader2, Save, BookOpen } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Toolbar } from "./Toolbar";
import {
  deserializeFromJson,
  serializeToPlain,
  type CustomElement,
  type CustomText,
} from "./slate-config";

interface BiographyEditorProps {
  /** 富文本初始值（biography_rich JSONB） */
  initialValue: unknown[] | null;
  /** 纯文本初始值（biography_plain） */
  initialPlain?: string | null;
  /** 保存回调，返回富文本 JSON 和纯文本 */
  onSave: (rich: unknown[], plain: string) => Promise<void>;
  /** 切换到阅读模式 */
  onReadMode?: () => void;
  /** 是否显示阅读模式按钮 */
  showReadMode?: boolean;
}

// 自定义元素渲染
const Element = ({ attributes, children, element }: any) => {
  switch (element.type) {
    case "heading-one":
      return (
        <h1 {...attributes} className="font-serif text-2xl font-bold mt-4 mb-2">
          {children}
        </h1>
      );
    case "heading-two":
      return (
        <h2 {...attributes} className="font-serif text-xl font-bold mt-3 mb-2">
          {children}
        </h2>
      );
    case "heading-three":
      return (
        <h3 {...attributes} className="font-serif text-lg font-semibold mt-2 mb-1">
          {children}
        </h3>
      );
    case "block-quote":
      return (
        <blockquote
          {...attributes}
          className="border-l-4 border-secondary pl-4 italic text-muted-foreground my-2"
        >
          {children}
        </blockquote>
      );
    case "numbered-list":
      return (
        <ol {...attributes} className="list-decimal list-inside space-y-1 my-2">
          {children}
        </ol>
      );
    case "bulleted-list":
      return (
        <ul {...attributes} className="list-disc list-inside space-y-1 my-2">
          {children}
        </ul>
      );
    case "list-item":
      return <li {...attributes}>{children}</li>;
    default:
      return (
        <p {...attributes} className="my-1 leading-relaxed">
          {children}
        </p>
      );
  }
};

// 自定义文本渲染（标记样式）
const Leaf = ({ attributes, children, leaf }: any) => {
  let styled = children;
  if (leaf.bold) {
    styled = <strong>{styled}</strong>;
  }
  if (leaf.italic) {
    styled = <em>{styled}</em>;
  }
  if (leaf.underline) {
    styled = <u>{styled}</u>;
  }
  return <span {...attributes}>{styled}</span>;
};

export function BiographyEditor({
  initialValue,
  initialPlain,
  onSave,
  onReadMode,
  showReadMode = true,
}: BiographyEditorProps) {
  const editor = React.useMemo(() => withReact(createEditor()), []);
  const [value, setValue] = React.useState<Descendant[]>(() =>
    deserializeFromJson(initialValue)
  );
  const [saving, setSaving] = React.useState(false);
  const [dirty, setDirty] = React.useState(false);

  const handleChange = (newValue: Descendant[]) => {
    setValue(newValue);
    setDirty(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const plain = serializeToPlain(value as unknown as (CustomElement | CustomText)[]);
      await onSave(value, plain);
      setDirty(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="font-serif text-lg flex items-center gap-2">
          生平传记
        </h3>
        <div className="flex gap-2">
          {showReadMode && onReadMode && (
            <Button type="button" variant="outline" size="sm" onClick={onReadMode}>
              <BookOpen className="h-4 w-4 mr-1" />
              阅读模式
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            onClick={handleSave}
            disabled={saving || !dirty}
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                保存中
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-1" />
                {dirty ? "保存生平" : "已保存"}
              </>
            )}
          </Button>
        </div>
      </div>

      <Slate editor={editor} initialValue={value} onChange={handleChange}>
        <Toolbar editor={editor} />
        <div className="border border-border rounded-b-md bg-background">
          <Editable
            renderElement={Element}
            renderLeaf={Leaf}
            placeholder="请输入生平传记..."
            className="min-h-[300px] p-4 font-serif text-base focus:outline-none prose prose-sm max-w-none"
            spellCheck={false}
          />
        </div>
      </Slate>

      {initialPlain && !dirty && (
        <p className="text-xs text-muted-foreground">
          当前纯文本长度：{initialPlain.length} 字（用于全文搜索）
        </p>
      )}
    </div>
  );
}
