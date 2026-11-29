import type { NextRequest } from "next/server";
import { exportFileName } from "@/lib/exports/files";
import { renderDtrPdf } from "@/lib/exports/pdf/dtr-pdf";
import { dtrExportQuery } from "@/lib/validations/exports";
import { exportRoute, generatedOn } from "@/server/exports/respond";
import { getDtrExport } from "@/server/queries/exports";

/** GET /api/exports/dtr?start=&end=&paper= → the DTR PDF for one period. */
export function GET(request: NextRequest) {
  return exportRoute(request, "DTR export", dtrExportQuery, async ({ start, end, paper }) => {
    const data = await getDtrExport(start, end);
    if (!data) return null;
    return {
      body: await renderDtrPdf({ ...data, paper, generatedOn: generatedOn() }),
      filename: exportFileName(["DTR", data.periodLabel, data.profile.studentName ?? ""], "pdf"),
      type: "pdf",
    };
  });
}
