// Excel 生成器
// 将 members 数据导出为 xlsx 文件

import * as XLSX from "xlsx";
import type { Database } from "@/types/database";

type MemberRow = Database["public"]["Tables"]["members"]["Row"];

// 导出字段顺序
const EXPORT_FIELDS: { field: keyof MemberRow; label: string }[] = [
  { field: "name", label: "姓名" },
  { field: "courtesy_name", label: "字" },
  { field: "generation_char", label: "字辈" },
  { field: "gender", label: "性别" },
  { field: "birth_year", label: "出生年" },
  { field: "birth_month", label: "出生月份" },
  { field: "birth_day", label: "出生日" },
  { field: "birth_year_lunar", label: "农历出生年" },
  { field: "death_year", label: "去世年" },
  { field: "death_month", label: "去世月份" },
  { field: "death_day", label: "去世日" },
  { field: "death_year_lunar", label: "农历去世年" },
  { field: "is_alive", label: "在世" },
  { field: "birth_place", label: "出生地" },
  { field: "birth_place_modern", label: "现代地名" },
  { field: "death_place", label: "去世地" },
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
 * 生成 Excel 文件 Blob
 */
export function generateExcelBlob(members: MemberRow[]): Blob {
  // 转换为导出格式
  const data = members.map((m) => {
    const row: Record<string, string | number | boolean> = {};
    for (const { field, label } of EXPORT_FIELDS) {
      const value = m[field];
      if (value == null) {
        row[label] = "";
      } else if (field === "gender") {
        row[label] = GENDER_LABELS[value as string] ?? value;
      } else if (field === "is_alive" || field === "is_famous") {
        row[label] = value ? "是" : "否";
      } else {
        row[label] = value as string | number;
      }
    }
    return row;
  });

  // 创建工作表
  const ws = XLSX.utils.json_to_sheet(data, {
    header: EXPORT_FIELDS.map((f) => f.label),
  });

  // 设置列宽
  ws["!cols"] = EXPORT_FIELDS.map(() => ({ wch: 12 }));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "家族成员");

  const buf = XLSX.write(wb, { type: "array", bookType: "xlsx" });
  return new Blob([buf], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}

/**
 * 触发浏览器下载
 */
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
