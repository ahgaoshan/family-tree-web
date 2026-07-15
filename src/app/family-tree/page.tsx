"use client";

import * as React from "react";
import { Plus, Settings2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MemberForm, type MemberFormValues } from "@/components/member/MemberForm";
import { MemberList } from "@/components/member/MemberList";
import { MemberSearch } from "@/components/member/MemberSearch";
import { DeleteMemberDialog } from "@/components/member/DeleteMemberDialog";
import { useFamily } from "@/app/family-tree/family-context";
import {
  createMember,
  deleteMember,
  listBranches,
  listGenerationChars,
  listMembers,
  updateMember,
  type MemberListFilters,
} from "@/lib/supabase/queries";
import type { Database } from "@/types/database";

type MemberRow = Database["public"]["Tables"]["members"]["Row"];

export default function FamilyTreePage() {
  const { family, role, refresh } = useFamily();

  const [members, setMembers] = React.useState<MemberRow[]>([]);
  const [total, setTotal] = React.useState(0);
  const [page, setPage] = React.useState(1);
  const [pageSize] = React.useState(20);
  const [filters, setFilters] = React.useState<MemberListFilters>({});
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [branches, setBranches] = React.useState<string[]>([]);
  const [generationChars, setGenerationChars] = React.useState<string[]>([]);

  // 弹窗状态
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<MemberRow | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<MemberRow | null>(
    null
  );
  const [deleteOpen, setDeleteOpen] = React.useState(false);

  const canEdit = role === "admin" || role === "editor";

  // 加载列表
  const loadMembers = React.useCallback(async () => {
    if (!family) return;
    setLoading(true);
    setError(null);
    try {
      const result = await listMembers(family.id, {
        filters,
        page,
        pageSize,
      });
      setMembers(result.data);
      setTotal(result.total);
    } catch (e) {
      setError(e instanceof Error ? e.message : "加载失败");
    } finally {
      setLoading(false);
    }
  }, [family, filters, page, pageSize]);

  // 加载筛选选项
  const loadFilterOptions = React.useCallback(async () => {
    if (!family) return;
    try {
      const [b, g] = await Promise.all([
        listBranches(family.id),
        listGenerationChars(family.id),
      ]);
      setBranches(b);
      setGenerationChars(g);
    } catch {
      // 静默失败，仅影响筛选下拉项
    }
  }, [family]);

  React.useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  React.useEffect(() => {
    loadFilterOptions();
  }, [loadFilterOptions]);

  // 处理搜索：重置到第 1 页
  const handleSearch = (next: MemberListFilters) => {
    setFilters(next);
    setPage(1);
  };

  // 打开新增
  const handleAdd = () => {
    setEditing(null);
    setFormOpen(true);
  };

  // 打开编辑
  const handleEdit = (m: MemberRow) => {
    setEditing(m);
    setFormOpen(true);
  };

  // 打开删除
  const handleDelete = (m: MemberRow) => {
    setDeleteTarget(m);
    setDeleteOpen(true);
  };

  // 提交表单
  const handleSubmit = async (values: MemberFormValues) => {
    if (!family) throw new Error("家族未加载");
    if (editing) {
      await updateMember(editing.id, values);
    } else {
      await createMember({ ...values, family_id: family.id });
    }
    setFormOpen(false);
    setEditing(null);
    await Promise.all([loadMembers(), loadFilterOptions()]);
    refresh();
  };

  // 确认删除
  const handleDeleteConfirm = async (m: MemberRow) => {
    await deleteMember(m.id);
    setDeleteTarget(null);
    await Promise.all([loadMembers(), loadFilterOptions()]);
    refresh();
  };

  // Supabase 未配置或未登录
  if (!family) {
    return (
      <div className="mx-auto max-w-2xl py-16">
        <div className="paper-card p-8 text-center space-y-4">
          <h2 className="font-serif text-2xl text-primary">家族未加载</h2>
          <p className="text-muted-foreground">
            {process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("your-project") ||
            !process.env.NEXT_PUBLIC_SUPABASE_URL
              ? "Supabase 尚未配置。请在 .env.local 中填写凭据并执行 SQL migration 后访问此页面。"
              : "请先登录后再访问家族族谱。"}
          </p>
          <div className="flex justify-center gap-2 pt-2">
            <Button asChild>
              <a href="/auth/login">前往登录</a>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* 标题区 */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-bold text-primary">
            {family.name}族谱
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            共 {total} 位成员 ·{" "}
            {family.founder_name && `始祖：${family.founder_name} · `}
            {role === "admin"
              ? "管理员"
              : role === "editor"
              ? "编辑者"
              : "只读访客"}
          </p>
        </div>
        {canEdit && (
          <Button onClick={handleAdd}>
            <Plus className="h-4 w-4 mr-2" />
            新增成员
          </Button>
        )}
      </header>

      {/* 错误提示 */}
      {error && (
        <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* 搜索筛选 */}
      <MemberSearch
        filters={filters}
        branches={branches}
        generationChars={generationChars}
        onSearch={handleSearch}
      />

      {/* 成员列表 */}
      <MemberList
        members={members}
        total={total}
        page={page}
        pageSize={pageSize}
        loading={loading}
        onPageChange={setPage}
        onEdit={canEdit ? handleEdit : undefined}
        onDelete={canEdit ? handleDelete : undefined}
        readOnly={!canEdit}
      />

      {/* 新增/编辑弹窗 */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editing ? "编辑成员" : "新增成员"}
            </DialogTitle>
            <DialogDescription>
              {editing
                ? `正在编辑 ${editing.name} 的档案信息`
                : `为 ${family.name} 添加新的家族成员`}
            </DialogDescription>
          </DialogHeader>
          <MemberForm
            family={family}
            member={editing ?? undefined}
            onSubmit={handleSubmit}
            onCancel={() => {
              setFormOpen(false);
              setEditing(null);
            }}
            submitLabel={editing ? "保存修改" : "新增成员"}
          />
        </DialogContent>
      </Dialog>

      {/* 删除确认 */}
      <DeleteMemberDialog
        member={deleteTarget}
        open={deleteOpen}
        onOpenChange={(v) => {
          setDeleteOpen(v);
          if (!v) setDeleteTarget(null);
        }}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
