// CSV 生成器
// 将 members 数据导出为 CSV 文件

import type { Database } from "@/types/database";

type MemberRow = Database["public"]["Tables"]["members"]["Row"];

const EXPORT_FIELDS: { field: keyof MemberRow; label: string }[] = [
  { field: "name", label: "姓名" },
  { field: "courtesy_name", label: "字" },
  { field: "generation_char", label: "字辈" },
  { field: "gender", label: "性别" },
  { field: "birth_year", label: "出生年" },
  { field: "birth_year_lunar", label: "农历出生年" },
  { field: "death_year", label: "去世年" },
  { field: "death_year_lunar", label: "农历去世年" },
  { field: "is_alive", label: "在世" },
  { field: "birth_place", label: "出生地" },
  { field: "birth_place_modern", label: "现代地名" },
  { field: "residence", label: "居住地" },
  { field: "official_title", label: "官职" },
  { field: "generation", label: "世代" },
  { field: "branch", label: "分支" },
  { field: "is_famous", label: "名人" },
];

const GENDER_LABELS: Record<string, string> = {
  male: "男",
  female: "女",
  other: "其他",
};

/**
 * 转义 CSV 字段（包含逗号/引号/换行时用引号包裹）
 */
function escapeCSVField(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * 生成 CSV 字符串
 */
export function generateCSVString(members: MemberRow[]): string {
  // 表头
  const headers = EXPORT_FIELDS.map((f) => escapeCSVField(f.label));
  const lines = [headers.join(",")];

  // 数据行
  for (const m of members) {
    const values = EXPORT_FIELDS.map(({ field }) => {
      const value = m[field];
      if (value == null) return "";
      if (field === "gender") {
        return escapeCSVField(GENDER_LABELS[value as string] ?? String(value));
      }
      if (field === "is_alive" || field === "is_famous") {
        return value ? "是" : "否";
      }
      return escapeCSVField(String(value));
    });
    lines.push(values.join(","));
  }

  // 添加 BOM 以支持 Excel 正确显示中文
  return "\uFEFF" + lines.join("\n");
}

/**
 * 生成 CSV Blob
 */
export function generateCSVBlob(members: MemberRow[]): Blob {
  const csv = generateCSVString(members);
  return new Blob([csv], { type: "text/csv;charset=utf-8;" });
}
