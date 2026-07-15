// CSV 解析器
// 解析上传的 CSV 文件，转换为 members 数组

import type { Database } from "@/types/database";

type MemberInsert = Database["public"]["Tables"]["members"]["Insert"];

export interface CSVParseResult {
  members: MemberInsert[];
  errors: string[];
  warnings: string[];
  totalCount: number;
}

// 字段映射（同 excel-parser）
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
};

const GENDER_MAP: Record<string, "male" | "female" | "other"> = {
  "男": "male",
  "male": "male",
  "女": "female",
  "female": "female",
  "其他": "other",
  "other": "other",
};

const BOOLEAN_MAP: Record<string, boolean> = {
  "是": true,
  "true": true,
  "1": true,
  "否": false,
  "false": false,
  "0": false,
};

/**
 * 简易 CSV 解析（支持引号包裹）
 */
function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      result.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

/**
 * 解析 CSV 文件
 */
export async function parseCSVFile(
  file: File,
  familyId: string
): Promise<CSVParseResult> {
  const errors: string[] = [];
  const warnings: string[] = [];
  const members: MemberInsert[] = [];

  try {
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter((l) => l.trim());

    if (lines.length < 2) {
      errors.push("CSV 文件只有表头或为空");
      return { members, errors, warnings, totalCount: 0 };
    }

    // 第一行为表头
    const headers = parseCSVLine(lines[0]).map((h) => h.trim());

    for (let i = 1; i < lines.length; i++) {
      const values = parseCSVLine(lines[i]);
      const row: Record<string, string> = {};
      headers.forEach((header, idx) => {
        row[header] = (values[idx] ?? "").trim();
      });

      const rowNum = i + 1;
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
      totalCount: lines.length - 1,
    };
  } catch (e) {
    errors.push(`CSV 文件读取失败: ${e instanceof Error ? e.message : "未知错误"}`);
    return { members, errors, warnings, totalCount: 0 };
  }
}

function parseRowToMember(
  row: Record<string, string>,
  familyId: string,
  rowNum: number,
  warnings: string[]
): MemberInsert | null {
  const member: MemberInsert = { family_id: familyId, name: "" };

  for (const [csvHeader, dbField] of Object.entries(FIELD_MAP)) {
    const value = row[csvHeader];
    if (!value) continue;

    try {
      switch (dbField) {
        case "name":
          member.name = value;
          break;
        case "courtesy_name":
          member.courtesy_name = value;
          break;
        case "generation_char":
          member.generation_char = value;
          break;
        case "gender": {
          const g = GENDER_MAP[value.toLowerCase()];
          member.gender = g ?? "other";
          if (!g) warnings.push(`第 ${rowNum} 行性别 "${value}" 无法识别`);
          break;
        }
        case "birth_year":
        case "death_year":
        case "birth_month":
        case "birth_day":
        case "death_month":
        case "death_day":
        case "generation": {
          const num = parseInt(value, 10);
          if (!isNaN(num)) (member as any)[dbField] = num;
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
          (member as any)[dbField] = value;
          break;
        case "is_alive":
        case "is_famous": {
          const b = BOOLEAN_MAP[value.toLowerCase()];
          (member as any)[dbField] = b ?? false;
          break;
        }
      }
    } catch {
      warnings.push(`第 ${rowNum} 行字段 "${csvHeader}" 解析失败`);
    }
  }

  if (!member.name) {
    warnings.push(`第 ${rowNum} 行缺少姓名，已跳过`);
    return null;
  }

  if (member.is_alive == null) {
    member.is_alive = member.death_year == null;
  }

  return member;
}
