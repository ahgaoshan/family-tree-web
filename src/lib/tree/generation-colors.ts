// 松柏绿瀑布式代际渐变色
// 节点颜色随 generation 深浅渐变（深绿 → 浅绿）

/**
 * 根据世代返回松柏绿渐变色
 * 第 1 世：深松柏绿
 * 第 N 世：逐渐变浅
 *
 * @param generation 世代（1-based）
 * @param maxGeneration 最大世代（用于计算渐变比例）
 * @returns HSL 颜色字符串
 */
export function getGenerationColor(
  generation: number | null | undefined,
  maxGeneration: number = 10
): string {
  if (generation == null || generation <= 0) {
    // 未定义世代：中性灰绿
    return "hsl(120, 8%, 50%)";
  }

  const gen = Math.max(1, generation);
  const max = Math.max(gen, maxGeneration);

  // 松柏绿基色：hsl(95, 60%, 25%)
  // 渐变到浅绿：hsl(95, 50%, 65%)
  const ratio = (gen - 1) / Math.max(1, max - 1);

  const hue = 95;
  const saturation = 60 - ratio * 10; // 60% → 50%
  const lightness = 25 + ratio * 40; // 25% → 65%

  return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}

/**
 * 获取节点边框色（基于世代，更深一些）
 */
export function getGenerationBorderColor(
  generation: number | null | undefined,
  maxGeneration: number = 10
): string {
  if (generation == null || generation <= 0) {
    return "hsl(120, 8%, 35%)";
  }

  const gen = Math.max(1, generation);
  const max = Math.max(gen, maxGeneration);
  const ratio = (gen - 1) / Math.max(1, max - 1);

  const hue = 95;
  const saturation = 60 - ratio * 10;
  const lightness = 18 + ratio * 30; // 边框更暗

  return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}

/**
 * 获取文字色（深底用浅色，浅底用深色）
 */
export function getGenerationTextColor(
  generation: number | null | undefined,
  maxGeneration: number = 10
): string {
  if (generation == null || generation <= 0) {
    return "hsl(0, 0%, 95%)";
  }

  const gen = Math.max(1, generation);
  const max = Math.max(gen, maxGeneration);
  const ratio = (gen - 1) / Math.max(1, max - 1);

  // 前 3 代用浅色文字，后面用深色
  if (ratio < 0.3) {
    return "hsl(40, 25%, 97%)"; // 宣纸白
  }
  return "hsl(240, 30%, 14%)"; // 墨黑
}
