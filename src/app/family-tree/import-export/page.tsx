"use client";

import * as React from "react";
import {
  Upload,
  Download,
  FileText,
  CheckCircle2,
  AlertCircle,
  Loader2,
  FileSpreadsheet,
  FileDown,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useFamily } from "@/app/family-tree/family-context";
import { listMembers } from "@/lib/supabase/queries";
import { parseExcelFile, generateTemplate } from "@/lib/import-export/excel-parser";
import { parseCSVFile } from "@/lib/import-export/csv-parser";
import { generateExcelBlob, downloadBlob } from "@/lib/import-export/excel-generator";
import { generateCSVBlob } from "@/lib/import-export/csv-generator";
import type { Database } from "@/types/database";

type MemberRow = Database["public"]["Tables"]["members"]["Row"];
type MemberInsert = Database["public"]["Tables"]["members"]["Insert"];

type Step = "select" | "preview" | "importing" | "done";

interface ParseResult {
  members: MemberInsert[];
  errors: string[];
  warnings: string[];
  totalCount: number;
}

export default function ImportExportPage() {
  const { family, role, refresh } = useFamily();

  const [step, setStep] = React.useState<Step>("select");
  const [parseResult, setParseResult] = React.useState<ParseResult | null>(null);
  const [fileName, setFileName] = React.useState("");
  const [importProgress, setImportProgress] = React.useState(0);
  const [importedCount, setImportedCount] = React.useState(0);
  const [importErrors, setImportErrors] = React.useState<string[]>([]);
  const [exportLoading, setExportLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const canEdit = role === "admin" || role === "editor";

  // 处理文件上传
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !family) return;

    setError(null);
    setFileName(file.name);
    setStep("select");

    try {
      const isExcel = file.name.endsWith(".xlsx") || file.name.endsWith(".xls");
      const isCSV = file.name.endsWith(".csv");

      if (!isExcel && !isCSV) {
        setError("请上传 .xlsx 或 .csv 文件");
        return;
      }

      const result = isExcel
        ? await parseExcelFile(file, family.id)
        : await parseCSVFile(file, family.id);

      setParseResult(result);
      setStep("preview");
    } catch (e) {
      setError(e instanceof Error ? e.message : "文件解析失败");
    }
  };

  // 确认导入
  const handleConfirmImport = async () => {
    if (!parseResult || !family) return;

    setStep("importing");
    setImportProgress(0);
    setImportErrors([]);

    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();

      let successCount = 0;
      const errors: string[] = [];

      // 分批导入（每批 50 条）
      const batchSize = 50;
      for (let i = 0; i < parseResult.members.length; i += batchSize) {
        const batch = parseResult.members.slice(i, i + batchSize);
        const { data, error: insertError } = await (supabase
          .from("members") as unknown as {
          insert: (rows: unknown[]) => { select: () => Promise<{ data: MemberRow[] | null; error: unknown }> };
        }).insert(batch as unknown[]).select();

        if (insertError) {
          errors.push(`第 ${i + 1}-${i + batch.length} 行导入失败: ${(insertError as { message?: string }).message ?? String(insertError)}`);
        } else {
          successCount += data?.length ?? 0;
        }

        setImportProgress(Math.round(((i + batch.length) / parseResult.members.length) * 100));
      }

      setImportedCount(successCount);
      setImportErrors(errors);
      setStep("done");
      await refresh();
    } catch (e) {
      setImportErrors([e instanceof Error ? e.message : "导入失败"]);
      setStep("done");
    }
  };

  // 导出
  const handleExport = async (format: "excel" | "csv") => {
    if (!family) return;
    setExportLoading(true);
    setError(null);
    try {
      const result = await listMembers(family.id, { pageSize: 1000 });
      const members = result.data;

      if (members.length === 0) {
        setError("暂无成员数据可导出");
        return;
      }

      const timestamp = new Date().toISOString().slice(0, 10);
      const familyName = family.name;

      if (format === "excel") {
        const blob = generateExcelBlob(members);
        downloadBlob(blob, `${familyName}_成员_${timestamp}.xlsx`);
      } else {
        const blob = generateCSVBlob(members);
        downloadBlob(blob, `${familyName}_成员_${timestamp}.csv`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "导出失败");
    } finally {
      setExportLoading(false);
    }
  };

  // 下载模板
  const handleDownloadTemplate = () => {
    const blob = generateTemplate();
    downloadBlob(blob, "族谱成员导入模板.xlsx");
  };

  // 重置
  const handleReset = () => {
    setStep("select");
    setParseResult(null);
    setFileName("");
    setImportProgress(0);
    setImportedCount(0);
    setImportErrors([]);
    setError(null);
  };

  if (!family) {
    return (
      <div className="mx-auto max-w-2xl py-16">
        <div className="paper-card p-8 text-center space-y-4">
          <FileText className="h-12 w-12 mx-auto text-muted-foreground opacity-50" />
          <h2 className="font-serif text-2xl text-primary">家族未加载</h2>
          <p className="text-muted-foreground text-sm">
            请先登录后再使用导入导出功能。
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <h1 className="font-serif text-3xl font-bold text-primary">
          数据导入导出
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          支持 Excel/CSV 批量导入导出家族成员数据
        </p>
      </header>

      {error && (
        <div className="paper-card p-3 text-destructive text-sm flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {/* 导出区域 */}
      <section className="paper-card p-6 space-y-4">
        <h2 className="font-serif text-lg font-bold flex items-center gap-2">
          <Download className="h-5 w-5 text-primary" />
          数据导出
        </h2>
        <p className="text-sm text-muted-foreground">
          将当前家族所有成员数据导出为 Excel 或 CSV 文件。
        </p>
        <div className="flex gap-2 flex-wrap">
          <Button
            onClick={() => handleExport("excel")}
            disabled={exportLoading}
          >
            {exportLoading ? (
              <Loader2 className="h-4 w-4 mr-1 animate-spin" />
            ) : (
              <FileSpreadsheet className="h-4 w-4 mr-1" />
            )}
            导出 Excel
          </Button>
          <Button
            variant="outline"
            onClick={() => handleExport("csv")}
            disabled={exportLoading}
          >
            <FileDown className="h-4 w-4 mr-1" />
            导出 CSV
          </Button>
        </div>
      </section>

      {/* 导入区域 */}
      {canEdit && (
        <section className="paper-card p-6 space-y-4">
          <h2 className="font-serif text-lg font-bold flex items-center gap-2">
            <Upload className="h-5 w-5 text-primary" />
            数据导入
          </h2>

          {step === "select" && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                上传 Excel 或 CSV 文件，预览后确认导入。
              </p>

              {/* 下载模板 */}
              <div className="flex items-center justify-between bg-muted/5 rounded-md p-3 border border-border">
                <div>
                  <p className="text-sm font-serif">需要导入模板？</p>
                  <p className="text-xs text-muted-foreground">
                    下载标准模板，按格式填写后导入
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={handleDownloadTemplate}>
                  <Download className="h-4 w-4 mr-1" />
                  下载模板
                </Button>
              </div>

              {/* 文件上传 */}
              <div>
                <Label className="text-sm">选择文件</Label>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileUpload}
                  className="mt-1 block w-full text-sm file:mr-3 file:py-2 file:px-4 file:rounded-md file:border-0 file:bg-primary file:text-primary-foreground hover:file:bg-primary/90 cursor-pointer"
                />
                {fileName && (
                  <p className="text-xs text-muted-foreground mt-1">
                    已选择: {fileName}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* 预览步骤 */}
          {step === "preview" && parseResult && (
            <div className="space-y-4">
              <div className="bg-muted/5 rounded-md p-3 border border-border">
                <p className="text-sm">
                  共解析出 <span className="font-bold text-primary">{parseResult.members.length}</span> 条成员数据
                  （原始 {parseResult.totalCount} 行）
                </p>
                {parseResult.warnings.length > 0 && (
                  <p className="text-xs text-amber-600 mt-1">
                    {parseResult.warnings.length} 条警告
                  </p>
                )}
                {parseResult.errors.length > 0 && (
                  <p className="text-xs text-destructive mt-1">
                    {parseResult.errors.length} 条错误
                  </p>
                )}
              </div>

              {/* 错误警告列表 */}
              {parseResult.warnings.length > 0 && (
                <details className="text-xs">
                  <summary className="cursor-pointer text-amber-600">
                    查看警告 ({parseResult.warnings.length})
                  </summary>
                  <ul className="mt-2 space-y-1 text-amber-600">
                    {parseResult.warnings.slice(0, 10).map((w, i) => (
                      <li key={i}>• {w}</li>
                    ))}
                    {parseResult.warnings.length > 10 && (
                      <li>... 等共 {parseResult.warnings.length} 条</li>
                    )}
                  </ul>
                </details>
              )}

              {parseResult.errors.length > 0 && (
                <details className="text-xs">
                  <summary className="cursor-pointer text-destructive">
                    查看错误 ({parseResult.errors.length})
                  </summary>
                  <ul className="mt-2 space-y-1 text-destructive">
                    {parseResult.errors.slice(0, 10).map((e, i) => (
                      <li key={i}>• {e}</li>
                    ))}
                  </ul>
                </details>
              )}

              {/* 预览数据 */}
              <div className="overflow-x-auto border border-border rounded-md max-h-60 overflow-y-auto">
                <table className="w-full text-xs">
                  <thead className="bg-muted/10 sticky top-0">
                    <tr>
                      <th className="p-2 text-left">#</th>
                      <th className="p-2 text-left">姓名</th>
                      <th className="p-2 text-left">字辈</th>
                      <th className="p-2 text-left">性别</th>
                      <th className="p-2 text-left">出生年</th>
                      <th className="p-2 text-left">世代</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parseResult.members.slice(0, 20).map((m, i) => (
                      <tr key={i} className="border-t border-border">
                        <td className="p-2">{i + 1}</td>
                        <td className="p-2 font-serif">{m.name}</td>
                        <td className="p-2">{m.generation_char ?? "-"}</td>
                        <td className="p-2">
                          {m.gender === "male" ? "男" : m.gender === "female" ? "女" : "其他"}
                        </td>
                        <td className="p-2">{m.birth_year ?? "-"}</td>
                        <td className="p-2">{m.generation ?? "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {parseResult.members.length > 20 && (
                  <p className="text-xs text-muted-foreground text-center p-2">
                    ... 等共 {parseResult.members.length} 条
                  </p>
                )}
              </div>

              <div className="flex gap-2">
                <Button onClick={handleConfirmImport}>
                  <CheckCircle2 className="h-4 w-4 mr-1" />
                  确认导入 {parseResult.members.length} 条
                </Button>
                <Button variant="outline" onClick={handleReset}>
                  取消
                </Button>
              </div>
            </div>
          )}

          {/* 导入中 */}
          {step === "importing" && (
            <div className="space-y-3 py-8 text-center">
              <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
              <p className="text-sm font-serif">正在导入数据...</p>
              <div className="max-w-md mx-auto">
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all"
                    style={{ width: `${importProgress}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-1">{importProgress}%</p>
              </div>
            </div>
          )}

          {/* 导入完成 */}
          {step === "done" && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 bg-pine-green/5 rounded-md p-4 border border-pine-green/20">
                <CheckCircle2 className="h-6 w-6 text-pine-green shrink-0" />
                <div>
                  <p className="font-serif font-bold text-pine-green">
                    导入完成
                  </p>
                  <p className="text-sm">
                    成功导入 <span className="font-bold">{importedCount}</span> 条成员数据
                  </p>
                </div>
              </div>

              {importErrors.length > 0 && (
                <div className="bg-destructive/5 rounded-md p-4 border border-destructive/20">
                  <p className="font-serif font-bold text-destructive mb-2">
                    部分错误 ({importErrors.length})
                  </p>
                  <ul className="text-xs text-destructive space-y-1 max-h-40 overflow-y-auto">
                    {importErrors.map((e, i) => (
                      <li key={i}>• {e}</li>
                    ))}
                  </ul>
                </div>
              )}

              <Button onClick={handleReset}>
                继续导入
              </Button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
