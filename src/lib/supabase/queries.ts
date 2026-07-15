// Supabase 数据查询层
// 封装成员、家族、关系相关的 CRUD 操作
// 所有函数均运行在浏览器端，使用 createClient()

import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/types/database";

type MemberRow = Database["public"]["Tables"]["members"]["Row"];
type MemberInsert = Database["public"]["Tables"]["members"]["Insert"];
type MemberUpdate = Database["public"]["Tables"]["members"]["Update"];
type FamilyRow = Database["public"]["Tables"]["families"]["Row"];
type RelationRow = Database["public"]["Tables"]["relations"]["Row"];
type RelationInsert = Database["public"]["Tables"]["relations"]["Insert"];

// ============== 家族 ==============

/**
 * 获取当前用户所属家族（取第一个）
 */
export async function getCurrentFamily(): Promise<FamilyRow | null> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: membership } = await supabase
    .from("family_memberships")
    .select("family_id, role")
    .eq("user_id", user.id)
    .order("joined_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!membership) return null;

  const familyId = (membership as { family_id: string }).family_id;

  const { data: family } = await supabase
    .from("families")
    .select("*")
    .eq("id", familyId)
    .maybeSingle();

  return family;
}

/**
 * 获取当前用户在指定家族中的角色
 */
export async function getCurrentUserRole(
  familyId: string
): Promise<"admin" | "editor" | "viewer" | null> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("family_memberships")
    .select("role")
    .eq("family_id", familyId)
    .eq("user_id", user.id)
    .maybeSingle();

  return (data as { role: "admin" | "editor" | "viewer" } | null)?.role ?? null;
}

// ============== 成员 ==============

export interface MemberListFilters {
  search?: string;
  generation?: number | null;
  generationChar?: string | null;
  branch?: string | null;
  gender?: "male" | "female" | "other" | null;
  isAlive?: boolean | null;
  isFamous?: boolean | null;
}

export interface MemberListOptions {
  filters?: MemberListFilters;
  page?: number;
  pageSize?: number;
  sortBy?: "name" | "birth_year" | "generation" | "sort_order" | "updated_at";
  sortOrder?: "asc" | "desc";
}

export interface MemberListResult {
  data: MemberRow[];
  total: number;
  page: number;
  pageSize: number;
}

/**
 * 列出家族成员（带筛选/分页/排序）
 */
export async function listMembers(
  familyId: string,
  options: MemberListOptions = {}
): Promise<MemberListResult> {
  const supabase = createClient();
  const {
    filters = {},
    page = 1,
    pageSize = 20,
    sortBy = "sort_order",
    sortOrder = "asc",
  } = options;

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("members")
    .select("*", { count: "exact" })
    .eq("family_id", familyId);

  if (filters.search) {
    query = query.or(
      `name.ilike.%${filters.search}%,courtesy_name.ilike.%${filters.search}%,official_title.ilike.%${filters.search}%,birth_place.ilike.%${filters.search}%,residence.ilike.%${filters.search}%`
    );
  }
  if (filters.generation != null) {
    query = query.eq("generation", filters.generation);
  }
  if (filters.generationChar) {
    query = query.eq("generation_char", filters.generationChar);
  }
  if (filters.branch) {
    query = query.eq("branch", filters.branch);
  }
  if (filters.gender) {
    query = query.eq("gender", filters.gender);
  }
  if (filters.isAlive != null) {
    query = query.eq("is_alive", filters.isAlive);
  }
  if (filters.isFamous != null) {
    query = query.eq("is_famous", filters.isFamous);
  }

  query = query.order(sortBy, { ascending: sortOrder === "asc" }).range(from, to);

  const { data, error, count } = await query;

  if (error) {
    throw new Error(`加载成员列表失败：${error.message}`);
  }

  return {
    data: data ?? [],
    total: count ?? 0,
    page,
    pageSize,
  };
}

/**
 * 获取单个成员
 */
export async function getMember(
  memberId: string
): Promise<MemberRow | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("members")
    .select("*")
    .eq("id", memberId)
    .maybeSingle();
  if (error) throw new Error(`加载成员失败：${error.message}`);
  return data;
}

/**
 * 创建成员
 */
export async function createMember(
  input: MemberInsert
): Promise<MemberRow> {
  const supabase = createClient();
  const { data, error } = await (supabase
    .from("members") as unknown as {
    insert: (rows: unknown) => { select: () => { single: () => Promise<{ data: MemberRow | null; error: { message: string } | null }> } };
  }).insert(input).select().single();
  if (error) throw new Error(`新增成员失败：${error.message}`);
  if (!data) throw new Error("新增成员失败：未返回数据");
  return data;
}

/**
 * 更新成员
 */
export async function updateMember(
  memberId: string,
  patch: MemberUpdate
): Promise<MemberRow> {
  const supabase = createClient();
  const { data, error } = await (supabase
    .from("members") as unknown as {
    update: (values: unknown) => { eq: (col: string, val: string) => { select: () => { single: () => Promise<{ data: MemberRow | null; error: { message: string } | null }> } } };
  }).update(patch).eq("id", memberId).select().single();
  if (error) throw new Error(`更新成员失败：${error.message}`);
  if (!data) throw new Error("更新成员失败：未返回数据");
  return data;
}

/**
 * 删除成员
 */
export async function deleteMember(memberId: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("members").delete().eq("id", memberId);
  if (error) throw new Error(`删除成员失败：${error.message}`);
}

// ============== 头像上传 ==============

/**
 * 上传成员头像到 Supabase Storage
 * @returns 公开访问 URL
 */
export async function uploadMemberAvatar(
  familyId: string,
  memberId: string,
  file: File
): Promise<string> {
  const supabase = createClient();
  const ext = file.name.split(".").pop() || "jpg";
  const path = `${familyId}/${memberId}.${ext}`;

  const { error } = await supabase.storage
    .from("avatars")
    .upload(path, file, { upsert: true });
  if (error) throw new Error(`头像上传失败：${error.message}`);

  const { data } = supabase.storage.from("avatars").getPublicUrl(path);
  return data.publicUrl;
}

// ============== 关系 ==============

/**
 * 列出家族所有关系
 */
export async function listRelations(
  familyId: string
): Promise<RelationRow[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("relations")
    .select("*")
    .eq("family_id", familyId)
    .order("created_at", { ascending: true });
  if (error) throw new Error(`加载关系列表失败：${error.message}`);
  return data ?? [];
}

/**
 * 列出指定成员的所有关系（包含入向和出向）
 */
export async function listMemberRelations(
  memberId: string
): Promise<RelationRow[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("relations")
    .select("*")
    .or(`from_member_id.eq.${memberId},to_member_id.eq.${memberId}`)
    .order("created_at", { ascending: true });
  if (error) throw new Error(`加载成员关系失败：${error.message}`);
  return data ?? [];
}

/**
 * 创建关系
 */
export async function createRelation(
  input: RelationInsert
): Promise<RelationRow> {
  const supabase = createClient();
  const { data, error } = await (supabase
    .from("relations") as unknown as {
    insert: (rows: unknown) => { select: () => { single: () => Promise<{ data: RelationRow | null; error: { message: string } | null }> } };
  }).insert(input).select().single();
  if (error) throw new Error(`新增关系失败：${error.message}`);
  if (!data) throw new Error("新增关系失败：未返回数据");
  return data;
}

/**
 * 删除关系
 */
export async function deleteRelation(relationId: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("relations")
    .delete()
    .eq("id", relationId);
  if (error) throw new Error(`删除关系失败：${error.message}`);
}

// ============== 元数据聚合 ==============

/**
 * 获取家族中所有分支（去重）
 */
export async function listBranches(familyId: string): Promise<string[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("members")
    .select("branch")
    .eq("family_id", familyId)
    .not("branch", "is", null);
  if (error) throw new Error(`加载分支失败：${error.message}`);
  const set = new Set<string>();
  ((data as { branch: string | null }[] | null) ?? []).forEach((row) => {
    if (row.branch) set.add(row.branch);
  });
  return Array.from(set);
}

/**
 * 获取家族中所有字辈（去重）
 */
export async function listGenerationChars(
  familyId: string
): Promise<string[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("members")
    .select("generation_char")
    .eq("family_id", familyId)
    .not("generation_char", "is", null);
  if (error) throw new Error(`加载字辈失败：${error.message}`);
  const set = new Set<string>();
  ((data as { generation_char: string | null }[] | null) ?? []).forEach((row) => {
    if (row.generation_char) set.add(row.generation_char);
  });
  return Array.from(set);
}
