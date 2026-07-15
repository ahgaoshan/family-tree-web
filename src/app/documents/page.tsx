"use client";

import * as React from "react";
import { FileText, Plus, Edit2, Trash2, Eye, Save, X, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useFamily } from "@/app/family-tree/family-context";
import type { Database, DocType } from "@/types/database";

type DocumentRow = Database["public"]["Tables"]["family_documents"]["Row"];

const DOC_TYPES: { value: string; label: string; color: string }[] = [
  { value: "story", label: "家族故事", color: "bg-primary/10 text-primary" },
  { value: "chronicle", label: "大事记", color: "bg-pine-green/10 text-pine-green" },
  { value: "rule", label: "族规", color: "bg-bronze/10 text-bronze" },
  { value: "eulogy", label: "祭文", color: "bg-vermilion/10 text-vermilion" },
  { value: "motto", label: "家训", color: "bg-gold/10 text-gold" },
  { value: "other", label: "其他", color: "bg-muted text-muted-foreground" },
];

function getDocTypeMeta(type: string) {
  return DOC_TYPES.find((t) => t.value === type) ?? DOC_TYPES[5];
}

/**
 * 简易 Markdown 预览（不依赖外部库）
 */
function MarkdownPreview({ content }: { content: string }) {
  const html = React.useMemo(() => {
    if (!content) return "";
    return content
      .replace(/^### (.+)$/gm, '<h3 class="font-serif text-lg font-bold mt-4 mb-2">$1</h3>')
      .replace(/^## (.+)$/gm, '<h2 class="font-serif text-xl font-bold mt-4 mb-2">$1</h2>')
      .replace(/^# (.+)$/gm, '<h1 class="font-serif text-2xl font-bold mt-4 mb-2">$1</h1>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/^- (.+)$/gm, '<li class="ml-4 list-disc">$1</li>')
      .replace(/^> (.+)$/gm, '<blockquote class="border-l-4 border-primary pl-3 italic text-muted-foreground my-2">$1</blockquote>')
      .replace(/\n\n/g, '</p><p class="my-2">')
      .replace(/\n/g, '<br/>');
  }, [content]);

  return (
    <div
      className="prose prose-sm max-w-none font-serif leading-relaxed"
      dangerouslySetInnerHTML={{
        __html: `<p class="my-2">${html}</p>`,
      }}
    />
  );
}

export default function DocumentsPage() {
  const { family, role } = useFamily();

  const [documents, setDocuments] = React.useState<DocumentRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [filterType, setFilterType] = React.useState<string>("all");

  // 编辑状态
  const [editingDoc, setEditingDoc] = React.useState<DocumentRow | null>(null);
  const [isCreating, setIsCreating] = React.useState(false);
  const [previewMode, setPreviewMode] = React.useState(false);
  const [saveError, setSaveError] = React.useState<string | null>(null);

  // 新建文档表单
  const [formData, setFormData] = React.useState<{
    title: string;
    content: string;
    doc_type: DocType;
    author: string;
    source: string;
  }>({
    title: "",
    content: "",
    doc_type: "story",
    author: "",
    source: "",
  });

  const canEdit = role === "admin" || role === "editor";

  // 加载文档列表
  const loadDocuments = React.useCallback(async () => {
    if (!family) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { data, error: queryError } = await supabase
        .from("family_documents")
        .select("*")
        .eq("family_id", family.id)
        .order("updated_at", { ascending: false });

      if (queryError) throw queryError;
      setDocuments(data ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "加载文档失败");
    } finally {
      setLoading(false);
    }
  }, [family]);

  React.useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  // 筛选文档
  const filteredDocs = React.useMemo(() => {
    return documents.filter((doc) => {
      if (filterType !== "all" && doc.doc_type !== filterType) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return (
          doc.title.toLowerCase().includes(q) ||
          (doc.content ?? "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [documents, filterType, searchQuery]);

  // 开始创建新文档
  const handleStartCreate = () => {
    setIsCreating(true);
    setEditingDoc(null);
    setFormData({
      title: "",
      content: "",
      doc_type: "story",
      author: "",
      source: "",
    });
    setPreviewMode(false);
  };

  // 开始编辑文档
  const handleStartEdit = (doc: DocumentRow) => {
    setEditingDoc(doc);
    setIsCreating(false);
    setFormData({
      title: doc.title,
      content: doc.content ?? "",
      doc_type: doc.doc_type,
      author: doc.author ?? "",
      source: doc.source ?? "",
    });
    setPreviewMode(false);
  };

  // 取消编辑
  const handleCancel = () => {
    setEditingDoc(null);
    setIsCreating(false);
    setSaveError(null);
  };

  // 保存文档
  const handleSave = async () => {
    if (!family || !formData.title.trim()) {
      setSaveError("请填写文档标题");
      return;
    }
    setSaveError(null);
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();

      if (isCreating) {
        const insertPayload = {
          family_id: family.id,
          title: formData.title,
          content: formData.content,
          doc_type: formData.doc_type,
          author: formData.author || null,
          source: formData.source || null,
        };
        const { data, error: insertError } = await (supabase
          .from("family_documents") as unknown as {
          insert: (rows: unknown[]) => { select: () => { single: () => Promise<{ data: DocumentRow | null; error: unknown }> } };
        }).insert([insertPayload]).select().single();

        if (insertError) throw insertError;
        if (data) setDocuments([data, ...documents]);
      } else if (editingDoc) {
        const updatePayload = {
          title: formData.title,
          content: formData.content,
          doc_type: formData.doc_type,
          author: formData.author || null,
          source: formData.source || null,
          updated_at: new Date().toISOString(),
        };
        const { data, error: updateError } = await (supabase
          .from("family_documents") as unknown as {
          update: (values: unknown) => { eq: (col: string, val: string) => { select: () => { single: () => Promise<{ data: DocumentRow | null; error: unknown }> } } };
        }).update(updatePayload).eq("id", editingDoc.id).select().single();

        if (updateError) throw updateError;
        if (data) setDocuments(documents.map((d) => (d.id === data.id ? data : d)));
      }

      handleCancel();
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "保存失败");
    }
  };

  // 删除文档
  const handleDelete = async (doc: DocumentRow) => {
    if (!confirm(`确认删除「${doc.title}」？`)) return;
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { error: deleteError } = await supabase
        .from("family_documents")
        .delete()
        .eq("id", doc.id);

      if (deleteError) throw deleteError;
      setDocuments(documents.filter((d) => d.id !== doc.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "删除失败");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!family) {
    return (
      <div className="mx-auto max-w-2xl py-16">
        <div className="paper-card p-8 text-center space-y-4">
          <FileText className="h-12 w-12 mx-auto text-muted-foreground opacity-50" />
          <h2 className="font-serif text-2xl text-primary">家族未加载</h2>
          <p className="text-muted-foreground text-sm">
            请先登录后再查看族谱文档。
          </p>
        </div>
      </div>
    );
  }

  // 编辑/创建模式
  if (isCreating || editingDoc) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <header className="flex items-center justify-between">
          <h1 className="font-serif text-2xl font-bold text-primary">
            {isCreating ? "新建文档" : "编辑文档"}
          </h1>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPreviewMode(!previewMode)}
            >
              <Eye className="h-4 w-4 mr-1" />
              {previewMode ? "编辑" : "预览"}
            </Button>
            <Button size="sm" onClick={handleSave}>
              <Save className="h-4 w-4 mr-1" />
              保存
            </Button>
            <Button variant="ghost" size="sm" onClick={handleCancel}>
              <X className="h-4 w-4 mr-1" />
              取消
            </Button>
          </div>
        </header>

        {saveError && (
          <div className="paper-card p-3 text-destructive text-sm">
            {saveError}
          </div>
        )}

        <div className="paper-card p-6 space-y-4">
          {/* 标题 */}
          <div>
            <Label className="text-sm font-bold">标题</Label>
            <Input
              className="mt-1"
              placeholder="请输入文档标题"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            />
          </div>

          {/* 类型 + 作者 */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-bold">文档类型</Label>
              <select
                className="mt-1 w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
                value={formData.doc_type}
                onChange={(e) => setFormData({ ...formData, doc_type: e.target.value as DocType })}
              >
                {DOC_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label className="text-sm font-bold">作者/来源</Label>
              <Input
                className="mt-1"
                placeholder="如：族长/老三房"
                value={formData.author}
                onChange={(e) => setFormData({ ...formData, author: e.target.value })}
              />
            </div>
          </div>

          {/* 内容 */}
          <div>
            <Label className="text-sm font-bold">内容（支持 Markdown）</Label>
            {previewMode ? (
              <div className="mt-1 min-h-[400px] p-4 border border-border rounded-md bg-muted/5">
                <MarkdownPreview content={formData.content} />
              </div>
            ) : (
              <textarea
                className="mt-1 w-full min-h-[400px] p-4 border border-input rounded-md bg-background text-sm font-mono resize-y"
                placeholder="支持 Markdown 格式：&#10;# 标题&#10;## 小标题&#10;**加粗** *斜体*&#10;- 列表项&#10;> 引用"
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              />
            )}
          </div>

          {/* 来源 */}
          <div>
            <Label className="text-sm font-bold">资料来源（可选）</Label>
            <Input
              className="mt-1"
              placeholder="如：《李氏家谱》卷三"
              value={formData.source}
              onChange={(e) => setFormData({ ...formData, source: e.target.value })}
            />
          </div>
        </div>
      </div>
    );
  }

  // 列表模式
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl font-bold text-primary">
            {family.name}族谱文档
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            共 {documents.length} 篇文档 · 家族故事/大事记/族规/祭文/家训
          </p>
        </div>
        {canEdit && (
          <Button onClick={handleStartCreate}>
            <Plus className="h-4 w-4 mr-1" />
            新建文档
          </Button>
        )}
      </header>

      {error && (
        <div className="paper-card p-3 text-destructive text-sm">{error}</div>
      )}

      {/* 搜索 + 筛选 */}
      <div className="flex gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-8"
            placeholder="搜索文档标题或内容..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <select
          className="h-10 px-3 rounded-md border border-input bg-background text-sm"
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
        >
          <option value="all">全部类型</option>
          {DOC_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </div>

      {/* 文档列表 */}
      {filteredDocs.length === 0 ? (
        <div className="paper-card p-12 text-center text-muted-foreground">
          <FileText className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p className="font-serif">
            {documents.length === 0
              ? "暂无文档，点击「新建文档」开始记录家族故事"
              : "未找到匹配的文档"}
          </p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filteredDocs.map((doc) => {
            const typeMeta = getDocTypeMeta(doc.doc_type);
            return (
              <div key={doc.id} className="paper-card p-4 space-y-2">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-serif text-lg font-bold text-primary">
                      {doc.title}
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline" className={cn("text-xs", typeMeta.color)}>
                        {typeMeta.label}
                      </Badge>
                      {doc.author && (
                        <span className="text-xs text-muted-foreground">
                          作者: {doc.author}
                        </span>
                      )}
                    </div>
                  </div>
                  {canEdit && (
                    <div className="flex gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7"
                        onClick={() => handleStartEdit(doc)}
                      >
                        <Edit2 className="h-3 w-3" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-destructive"
                        onClick={() => handleDelete(doc)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  )}
                </div>
                {/* 内容预览（前 100 字） */}
                <p className="text-sm text-muted-foreground line-clamp-3 font-serif">
                  {(doc.content ?? "").replace(/[#*>-]/g, "").slice(0, 100)}
                  {(doc.content ?? "").length > 100 ? "..." : ""}
                </p>
                <p className="text-xs text-muted-foreground">
                  更新于: {new Date(doc.updated_at).toLocaleDateString("zh-CN")}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
