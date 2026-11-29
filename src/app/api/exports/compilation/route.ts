import type { NextRequest } from "next/server";
import { exportFileName } from "@/lib/exports/files";
import { renderCompilationPdf } from "@/lib/exports/pdf/report-pdf";
import { buildReportDocx, docxToBuffer } from "@/lib/exports/report-docx";
import { compilationExportQuery } from "@/lib/validations/exports";
import { exportRoute } from "@/server/exports/respond";
import { getCompilationExport } from "@/server/queries/exports";

/** GET /api/exports/compilation?format=pdf|docx&paper= → cover page + every FINAL/SUBMITTED report. */
export function GET(request: NextRequest) {
  return exportRoute(request, "Compilation export", compilationExportQuery, async ({ format, paper }) => {
    const data = await getCompilationExport();
    if (!data || data.reports.length === 0) return null;
    const filename = exportFileName(["OJT Narrative Report", data.profile.studentName ?? ""], format);
    const body =
      format === "pdf"
        ? await renderCompilationPdf({ ...data, paper })
        : await docxToBuffer(buildReportDocx({ ...data, paper, title: "OJT Narrative Report" }));
    return { body, filename, type: format };
  });
}
