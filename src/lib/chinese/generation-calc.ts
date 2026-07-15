// 世代计算工具
// 规则：
//   1. 始祖为第 1 世
//   2. 每代 +1（子辈 = 父辈 + 1）
//   3. 若家族已定义字辈序列（generation_chars），优先用字辈在序列中的位置确定世代
//   4. 字辈不在序列中时回退到父辈 +1
//   5. 既无父辈也无字辈匹配时返回 null（需用户手动指定）

import type { Database } from "@/types/database";

type MemberRow = Database["public"]["Tables"]["members"]["Row"];
type RelationRow = Database["public"]["Tables"]["relations"]["Row"];

/**
 * 将 families.generation_chars 字符串解析为字辈数组
 * 支持中文逗号、英文逗号、空格、顿号分隔
 */
export function parseGenerationChars(raw: string | null | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(/[，,\s、]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/**
 * 根据字辈字符返回其在家族字辈序列中的位置（1-based）
 * 若未找到返回 null
 */
export function generationFromChar(
  generationChar: string | null | undefined,
  generationChars: string | null | undefined
): number | null {
  if (!generationChar) return null;
  const chars = parseGenerationChars(generationChars);
  const idx = chars.findIndex((c) => c === generationChar);
  return idx >= 0 ? idx + 1 : null;
}

/**
 * 根据父辈世代计算子辈世代
 */
export function generationFromParent(
  parentGeneration: number | null | undefined
): number | null {
  if (parentGeneration == null) return null;
  return parentGeneration + 1;
}

/**
 * 综合计算世代
 * 优先级：
 *   1. 字辈序列匹配
 *   2. 父辈世代 + 1
 *   3. null
 */
export function calculateGeneration(args: {
  generationChar?: string | null;
  familyGenerationChars?: string | null;
  parentGeneration?: number | null;
}): number | null {
  const { generationChar, familyGenerationChars, parentGeneration } = args;
  return (
    generationFromChar(generationChar, familyGenerationChars) ??
    generationFromParent(parentGeneration)
  );
}

/**
 * 在 members + relations 数据中查找指定成员的父辈
 * 仅返回生物学父或母（relation_type = father | mother）
 */
export function findParents(
  memberId: string,
  members: MemberRow[],
  relations: RelationRow[]
): MemberRow[] {
  const parentIds = relations
    .filter(
      (r) =>
        r.to_member_id === memberId &&
        (r.relation_type === "father" || r.relation_type === "mother")
    )
    .map((r) => r.from_member_id);
  return members.filter((m) => parentIds.includes(m.id));
}

/**
 * 中文世代显示
 * 1 → 一世祖
 * 2 → 二世祖
 * ...
 */
const CN_DIGITS = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九"];
const CN_TENS = ["", "十", "廿", "卅", "四十", "五十", "六十", "七十", "八十", "九十"];

export function generationToChinese(generation: number | null | undefined): string {
  if (generation == null) return "未定";
  if (generation <= 0) return "未定";
  if (generation < 10) return `${CN_DIGITS[generation]}世祖`;
  if (generation < 100) {
    const ten = Math.floor(generation / 10);
    const one = generation % 10;
    const tenStr = CN_TENS[ten] || `${CN_DIGITS[ten]}十`;
    const oneStr = one === 0 ? "" : CN_DIGITS[one];
    return `${tenStr}${oneStr}世祖`;
  }
  return `第${generation}世`;
}
