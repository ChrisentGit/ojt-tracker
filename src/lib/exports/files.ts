import type { ReportStatusValue } from "@/lib/reports/status";

export const PAPER_SIZES = ["A4", "LETTER"] as const;
export type PaperSize = (typeof PAPER_SIZES)[number];

/** Cookie that remembers the paper size picked on /exports (a per-device convenience). */
export const PAPER_COOKIE = "exportPaper";

/** Any value → a supported paper size (A4 unless it's exactly "LETTER"). */
export function toPaperSize(value: string | null | undefined): PaperSize {
  return value === "LETTER" ? "LETTER" : "A4";
}

/** Page size in twentieths of a point, for DOCX. */
export const DOCX_PAGE_SIZE: Record<PaperSize, { width: number; height: number }> = {
  A4: { width: 11906, height: 16838 },
  LETTER: { width: 12240, height: 15840 },
};

/**
 * A safe ASCII download name: words joined by "-", parts joined by "_".
 * `exportFileName(["Week 3", "Feb 8–14, 2027"], "pdf")` → "Week-3_Feb-8-14-2027.pdf".
 */
export function exportFileName(parts: readonly string[], extension: string): string {
  const slug = (part: string) =>
    part
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "") // drop accents: ñ → n
      .replace(/[^\x20-\x7e]/g, " ") // dashes and other non-ASCII → space
      .replace(/[^A-Za-z0-9]+/g, " ")
      .trim()
      .replace(/\s+/g, "-");
  const name = parts.map(slug).filter(Boolean).join("_") || "export";
  return `${name}.${extension}`;
}

/** Reports that go into the full narrative compilation: FINAL or SUBMITTED, oldest week first. */
export function selectCompilationReports<T extends { weekStart: string; status: ReportStatusValue }>(
  reports: readonly T[],
): T[] {
  return reports
    .filter((r) => r.status === "FINAL" || r.status === "SUBMITTED")
    .sort((a, b) => (a.weekStart < b.weekStart ? -1 : a.weekStart > b.weekStart ? 1 : 0));
}
