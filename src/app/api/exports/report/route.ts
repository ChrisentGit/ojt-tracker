import type { NextRequest } from "next/server";
import { exportFileName } from "@/lib/exports/files";
import { renderReportPdf } from "@/lib/exports/pdf/report-pdf";
import { buildReportDocx, docxToBuffer } from "@/lib/exports/report-docx";
import { reportExportQuery } from "@/lib/validations/exports";
import { exportRoute } from "@/server/exports/respond";
import { getReportExport } from "@/server/queries/exports";

/** GET /api/exports/report?week=&format=pdf|docx&paper= → one weekly report. */
export function GET(request: NextRequest) {
  return exportRoute(request, "Report export", reportExportQuery, async ({ week, format, paper }) => {
    const data = await getReportExport(week);
    if (!data) return null;
    const { report, profile } = data;
    const filename = exportFileName(
      [`Week ${String(report.weekNumber).padStart(2, "0")}`, "Weekly Report", report.rangeLabel],
      format,
    );
    const body =
      format === "pdf"
        ? await renderReportPdf({ report, profile, paper })
        : await docxToBuffer(buildReportDocx({ reports: [report], profile, paper, title: report.title }));
    return { body, filename, type: format };
  });
}
