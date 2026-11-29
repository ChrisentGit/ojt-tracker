import type { ReportBlock } from "@/lib/exports/report-blocks";

/** Who and where: shown on every export. Any field may be missing (all optional in Settings). */
export type ExportProfile = {
  studentName: string | null;
  schoolName: string | null;
  course: string | null;
  companyName: string | null;
  department: string | null;
  roleTitle: string | null;
  supervisorName: string | null;
};

/** One weekly report, ready to render. */
export type ReportExport = {
  weekNumber: number;
  /** e.g. "Feb 8–14, 2027". */
  rangeLabel: string;
  /** Credited minutes that week. */
  creditedMinutes: number;
  title: string;
  blocks: ReportBlock[];
};

/** Cover page of the full narrative compilation. */
export type CompilationCover = {
  /** e.g. "Feb 1 – May 28, 2027". */
  ojtRangeLabel: string;
  totalCreditedMinutes: number;
};

/** "Course · School", skipping whichever is missing. */
export function courseAndSchool(profile: ExportProfile): string {
  return [profile.course, profile.schoolName].filter(Boolean).join(" · ");
}
