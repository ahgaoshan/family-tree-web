// 双向关系自动维护
// 当用户添加一条 A → B（关系类型 X）的关系时，自动创建对应的反向关系 B → A（关系类型 Y）
// 例：A 是 B 的 father → 自动创建 B 是 A 的 son/daughter（依 B 性别而定）

import type { Database } from "@/types/database";

type Gender = Database["public"]["Tables"]["members"]["Row"]["gender"];
type RelationType = Database["public"]["Tables"]["relations"]["Row"]["relation_type"];
type MemberRow = Database["public"]["Tables"]["members"]["Row"];
type RelationInsert = Database["public"]["Tables"]["relations"]["Insert"];

/**
 * 关系类型中文标签
 */
export const RELATION_LABELS: Record<RelationType, string> = {
  father: "父",
  mother: "母",
  son: "子",
  daughter: "女",
  spouse: "配偶",
  brother: "兄/弟",
  sister: "姐/妹",
  adoptive_father: "养父",
  adoptive_mother: "养母",
  adopted: "养子女",
};

/**
 * 反向关系映射
 * 给定 from → to 的 relation_type，返回 to → from 的 relation_type
 *
 * 注意：son/daughter 的反向取决于父辈性别：
 *   - 若父为 male → father
 *   - 若父为 female → mother
 * 这里返回一个需要性别判定的映射
 */
const REVERSE_RELATION_MAP: Record<RelationType, RelationType> = {
  father: "son", // 反向需依据子辈性别判断 son/daughter
  mother: "son", // 同上
  son: "father", // 反向需依据父辈性别判断 father/mother
  daughter: "father", // 同上
  spouse: "spouse",
  brother: "brother", // 兄弟姐妹反向依性别
  sister: "sister",
  adoptive_father: "adopted",
  adoptive_mother: "adopted",
  adopted: "adoptive_father", // 反向需依据养父母性别判断
};

/**
 * 根据反向目标成员的性别修正关系类型
 */
function adjustByGender(
  baseType: RelationType,
  targetGender: Gender
): RelationType {
  // 当原关系是 father/mother（即 to 是子女），反向关系依 to 的性别决定 son/daughter
  if (baseType === "son") {
    return targetGender === "female" ? "daughter" : "son";
  }
  // 当原关系是 son/daughter（即 to 是父母），反向关系依 to 的性别决定 father/mother
  if (baseType === "father") {
    return targetGender === "female" ? "mother" : "father";
  }
  // 当原关系是 adoptive_father/adoptive_mother（即 to 是养子女），反向为 adopted
  // 当原关系是 adopted（即 to 是养父母），反向依 to 的性别判断
  if (baseType === "adoptive_father") {
    return targetGender === "female" ? "adoptive_mother" : "adoptive_father";
  }
  // 兄弟姐妹反向依性别
  if (baseType === "brother" || baseType === "sister") {
    return targetGender === "female" ? "sister" : "brother";
  }
  return baseType;
}

/**
 * 计算反向关系
 * @param originalType 原始关系类型（from → to）
 * @param toMemberGender 原始关系中 to 端成员的性别（用于 son/daughter 修正）
 * @returns 反向关系类型（to → from）
 */
export function getReverseRelationType(
  originalType: RelationType,
  toMemberGender: Gender
): RelationType {
  const baseReverse = REVERSE_RELATION_MAP[originalType];
  return adjustByGender(baseReverse, toMemberGender);
}

/**
 * 给定一条原始关系，生成其反向关系的 Insert 数据
 * 自动跳过配偶关系的反向（因为配偶是同向的，不应重复创建）
 *
 * @param original 原始关系 Insert 数据
 * @param fromMember 原始关系中 from 端的成员（用于性别判定）
 * @param toMember 原始关系中 to 端的成员（用于性别判定）
 * @returns 反向关系的 Insert 数据数组（可能为空数组，如配偶关系不需要反向）
 */
export function buildReverseRelations(
  original: RelationInsert,
  fromMember: MemberRow,
  toMember: MemberRow
): RelationInsert[] {
  // 配偶关系是对称的，无需创建反向
  if (original.relation_type === "spouse") {
    return [];
  }

  const reverseType = getReverseRelationType(
    original.relation_type,
    fromMember.gender // 反向关系中 to 端就是原 from，所以用 from 的性别判定
  );

  return [
    {
      family_id: original.family_id,
      from_member_id: original.to_member_id,
      to_member_id: original.from_member_id,
      relation_type: reverseType,
      marriage_year: original.marriage_year ?? null,
      marriage_year_display: original.marriage_year_display ?? null,
      notes: original.notes ?? null,
      is_primary: original.is_primary ?? true,
    },
  ];
}
