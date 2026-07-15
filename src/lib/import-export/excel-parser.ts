// Excel 解析器
// 解析上传的 xlsx 文件，转换为 members 数组

import * as XLSX from "xlsx";
import type { Database } from "@/types/database";

type MemberInsert = Database["public"]["Tables"]["members"]["Insert"];

export interface ExcelParseResult {
  members: MemberInsert[];
  errors: string[];
  warnings: string[];
  totalCount: number;
}

// 字段映射：Excel 表头 → 数据库字段
const FIELD_MAP: Record<string, keyof MemberInsert> = {
  "姓名": "name",
  "name": "name",
  "字": "courtesy_name",
  "字辈": "generation_char",
  "性别": "gender",
  "gender": "gender",
  "出生年": "birth_year",
  "出生月份": "birth_month",
  "出生日": "birth_day",
  "农历出生年": "birth_year_lunar",
  "去世年": "death_year",
  "去世月份": "death_month",
  "去世日": "death_day",
  "农历去世年": "death_year_lunar",
  "在世": "is_alive",
  "出生地": "birth_place",
  "现代地名": "birth_place_modern",
  "去世地": "death_place",
  "居住地": "residence",
  "官职": "official_title",
  "世代": "generation",
  "分支": "branch",
  "名人": "is_famous",
  "头像": "avatar_url",
};

// 性别映射
const GENDER_MAP: Record<string, "male" | "female" | "other"> = {
  "男": "male",
  "male": "male",
  "m": "male",
  "女": "female",
  "female": "female",
  "f": "female",
  "其他": "other",
  "other": "other",
};

// 布尔值映射
const BOOLEAN_MAP: Record<string, boolean> = {
  "是": true,
  "true": true,
  "1": true,
  "y": true,
  "yes": true,
  "否": false,
  "false": false,
  "0": false,
  "n": false,
  "no": false,
};

/**
 * 解析 Excel 文件
 */
export async function parseExcelFile(
  file: File,
  familyId: string
): Promise<ExcelParseResult> {
  const errors: string[] = [];
  const warnings: string[] = [];
  const members: MemberInsert[] = [];

  try {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: "array" });

    // 获取第一个工作表
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      errors.push("Excel 文件中没有工作表");
      return { members, errors, warnings, totalCount: 0 };
    }

    const sheet = workbook.Sheets[sheetName];
    const rows: Record<string, unknown>[] = XLSX.utils.sheet_to_json(sheet, {
      defval: "",
      raw: false,
    });

    if (rows.length === 0) {
      errors.push("Excel 工作表中没有数据");
      return { members, errors, warnings, totalCount: 0 };
    }

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2; // Excel 行号（含表头）

      try {
        const member = parseRowToMember(row, familyId, rowNum, warnings);
        if (member) {
          members.push(member);
        }
      } catch (e) {
        errors.push(`第 ${rowNum} 行解析失败: ${e instanceof Error ? e.message : "未知错误"}`);
      }
    }

    return {
      members,
      errors,
      warnings,
      totalCount: rows.length,
    };
  } catch (e) {
    errors.push(`Excel 文件读取失败: ${e instanceof Error ? e.message : "未知错误"}`);
    return { members, errors, warnings, totalCount: 0 };
  }
}

/**
 * 将一行数据解析为 member 对象
 */
function parseRowToMember(
  row: Record<string, unknown>,
  familyId: string,
  rowNum: number,
  warnings: string[]
): MemberInsert | null {
  const member: MemberInsert = { family_id: familyId, name: "" };

  // 遍历字段映射
  for (const [excelHeader, dbField] of Object.entries(FIELD_MAP)) {
    const value = row[excelHeader];
    if (value == null || value === "") continue;

    try {
      switch (dbField) {
        case "name":
          member.name = String(value).trim();
          break;
        case "courtesy_name":
          member.courtesy_name = String(value).trim();
          break;
        case "generation_char":
          member.generation_char = String(value).trim();
          break;
        case "gender": {
          const g = GENDER_MAP[String(value).toLowerCase().trim()];
          if (g) {
            member.gender = g;
          } else {
            warnings.push(`第 ${rowNum} 行性别 "${value}" 无法识别，默认设为 other`);
            member.gender = "other";
          }
          break;
        }
        case "birth_year":
        case "death_year":
        case "birth_month":
        case "birth_day":
        case "death_month":
        case "death_day":
        case "generation": {
          const num = parseInt(String(value), 10);
          if (!isNaN(num)) {
            (member as any)[dbField] = num;
          }
          break;
        }
        case "birth_year_lunar":
        case "death_year_lunar":
        case "birth_place":
        case "birth_place_modern":
        case "death_place":
        case "residence":
        case "official_title":
        case "branch":
        case "avatar_url":
          (member as any)[dbField] = String(value).trim();
          break;
        case "is_alive":
        case "is_famous": {
          const b = BOOLEAN_MAP[String(value).toLowerCase().trim()];
          (member as any)[dbField] = b ?? false;
          break;
        }
      }
    } catch {
      warnings.push(`第 ${rowNum} 行字段 "${excelHeader}" 解析失败`);
    }
  }

  // 校验必填字段
  if (!member.name) {
    warnings.push(`第 ${rowNum} 行缺少姓名，已跳过`);
    return null;
  }

  // 如果没指定在世状态，根据去世年推断
  if (member.is_alive == null) {
    member.is_alive = member.death_year == null;
  }

  return member;
}

/**
 * 生成导入模板
 */
export function generateTemplate(): Blob {
  const templateData = [
    {
      "姓名": "示例：李明远",
      "字": "子厚",
      "字辈": "明",
      "性别": "男",
      "出生年": 1950,
      "出生月份": 3,
      "出生日": 15,
      "农历出生年": "庚寅年",
      "去世年": "",
      "农历去世年": "",
      "在世": "是",
      "出生地": "河南固始",
      "现代地名": "河南省固始县",
      "居住地": "北京",
      "官职": "",
      "世代": 5,
      "分支": "长房",
      "名人": "否",
    },
  ];

  const ws = XLSX.utils.json_to_sheet(templateData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "成员导入模板");

  const buf = XLSX.write(wb, { type: "array", bookType: "xlsx" });
  return new Blob([buf], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}
