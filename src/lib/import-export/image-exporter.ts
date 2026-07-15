// 图片导出工具
// 使用 html-to-image 捕获 DOM 元素并生成高清图片

import { toPng, toJpeg, toSvg } from "html-to-image";

export interface ExportOptions {
  /** 分辨率倍数（1/2/4） */
  pixelRatio?: number;
  /** 背景色 */
  backgroundColor?: string;
  /** 水印文字 */
  watermark?: string;
  /** 水印位置 */
  watermarkPosition?: "top-left" | "top-right" | "bottom-left" | "bottom-right" | "center";
  /** 水印透明度 */
  watermarkOpacity?: number;
  /** 水印字体大小 */
  watermarkFontSize?: number;
  /** 输出格式 */
  format?: "png" | "jpeg" | "svg";
  /** 输出质量（仅 jpeg） */
  quality?: number;
}

/**
 * 在 DOM 元素上添加水印
 */
function addWatermark(
  element: HTMLElement,
  options: Required<Pick<ExportOptions, "watermark" | "watermarkPosition" | "watermarkOpacity" | "watermarkFontSize">>
) {
  const watermark = document.createElement("div");
  watermark.style.position = "absolute";
  watermark.style.fontFamily = "serif";
  watermark.style.fontSize = `${options.watermarkFontSize}px`;
  watermark.style.color = `rgba(139, 37, 0, ${options.watermarkOpacity})`;
  watermark.style.pointerEvents = "none";
  watermark.style.zIndex = "9999";
  watermark.style.whiteSpace = "nowrap";
  watermark.textContent = options.watermark;

  switch (options.watermarkPosition) {
    case "top-left":
      watermark.style.top = "20px";
      watermark.style.left = "20px";
      break;
    case "top-right":
      watermark.style.top = "20px";
      watermark.style.right = "20px";
      break;
    case "bottom-left":
      watermark.style.bottom = "20px";
      watermark.style.left = "20px";
      break;
    case "bottom-right":
      watermark.style.bottom = "20px";
      watermark.style.right = "20px";
      break;
    case "center":
      watermark.style.top = "50%";
      watermark.style.left = "50%";
      watermark.style.transform = "translate(-50%, -50%)";
      watermark.style.fontSize = `${options.watermarkFontSize * 2}px`;
      break;
  }

  // 确保父元素是相对定位
  const originalPosition = element.style.position;
  if (originalPosition !== "relative" && originalPosition !== "absolute") {
    element.style.position = "relative";
  }
  element.appendChild(watermark);

  return () => {
    element.removeChild(watermark);
    element.style.position = originalPosition;
  };
}

/**
 * 导出 DOM 元素为图片
 */
export async function exportElementAsImage(
  element: HTMLElement,
  filename: string,
  options: ExportOptions = {}
): Promise<void> {
  const {
    pixelRatio = 2,
    backgroundColor = "#F5F0E8",
    watermark,
    watermarkPosition = "bottom-right",
    watermarkOpacity = 0.6,
    watermarkFontSize = 14,
    format = "png",
    quality = 0.95,
  } = options;

  // 添加水印
  let removeWatermark: (() => void) | null = null;
  if (watermark) {
    removeWatermark = addWatermark(element, {
      watermark,
      watermarkPosition,
      watermarkOpacity,
      watermarkFontSize,
    });
  }

  try {
    const filter = (node: HTMLElement) => {
      // 过滤掉控制按钮等不需要的元素
      return !node.classList?.contains("export-exclude");
    };

    let dataUrl: string;
    const exportOptions = {
      pixelRatio,
      backgroundColor,
      filter,
      cacheBust: true,
      quality,
    };

    switch (format) {
      case "png":
        dataUrl = await toPng(element, exportOptions);
        break;
      case "jpeg":
        dataUrl = await toJpeg(element, exportOptions);
        break;
      case "svg":
        dataUrl = await toSvg(element, exportOptions);
        break;
      default:
        dataUrl = await toPng(element, exportOptions);
    }

    // 触发下载
    const link = document.createElement("a");
    link.download = `${filename}.${format === "jpeg" ? "jpg" : format}`;
    link.href = dataUrl;
    link.click();
  } finally {
    // 移除水印
    removeWatermark?.();
  }
}

/**
 * 导出族谱图
 */
export async function exportFamilyTree(
  element: HTMLElement,
  familyName: string,
  options: ExportOptions = {}
): Promise<void> {
  const timestamp = new Date().toISOString().slice(0, 10);
  const filename = `${familyName}_族谱图_${timestamp}`;
  await exportElementAsImage(element, filename, {
    backgroundColor: "#F5F0E8",
    watermark: `${familyName} · ${timestamp}`,
    watermarkPosition: "bottom-right",
    ...options,
  });
}
