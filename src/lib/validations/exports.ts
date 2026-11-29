import { z } from "zod";
import { PAPER_SIZES } from "@/lib/exports/files";
import { dateOnly } from "@/lib/validations/common";

/** Optional: when missing, the route uses the paper-size cookie, then A4. */
const paper = z.enum(PAPER_SIZES).optional();
const format = z.enum(["pdf", "docx"]);

/** GET /api/exports/dtr?start=&end=&paper= */
export const dtrExportQuery = z.object({ start: dateOnly, end: dateOnly, paper });

/** GET /api/exports/report?week=&format=&paper= */
export const reportExportQuery = z.object({ week: dateOnly, format, paper });

/** GET /api/exports/compilation?format=&paper= */
export const compilationExportQuery = z.object({ format, paper });

/** URLSearchParams → plain object for Zod (empty values become undefined). */
export function searchParamsObject(params: URLSearchParams): Record<string, string | undefined> {
  return Object.fromEntries([...params.entries()].map(([k, v]) => [k, v === "" ? undefined : v]));
}
