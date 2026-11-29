import { addDaysToDateString, daysBetween } from "@/lib/dates";

/** Rule 14. NOT_STARTED means there's no WeeklyReport row yet. */
export type ReportStatusValue = "NOT_STARTED" | "DRAFT" | "FINAL" | "SUBMITTED";

export const REPORT_STATUS_LABELS: Record<ReportStatusValue, string> = {
  NOT_STARTED: "Not started",
  DRAFT: "Draft",
  FINAL: "Final",
  SUBMITTED: "Submitted",
};

/** Where a week's report stands against its due date (rule 15). */
export type ReportDeadline = "submitted" | "overdue" | "due_soon" | "upcoming";

/** A report is "due soon" when its due date is today or within this many days (rule 15). */
export const DUE_SOON_DAYS = 2;

/** Rule 13: due date = `weekStart + reportDueOffsetDays` (`yyyy-MM-dd`). */
export function reportDueDate(weekStart: string, offsetDays: number): string {
  return addDaysToDateString(weekStart, offsetDays);
}

/**
 * Rule 15: overdue if today is past the due date and the report isn't SUBMITTED;
 * due soon if the due date is today or within the next `DUE_SOON_DAYS` days.
 */
export function reportDeadline(input: {
  status: ReportStatusValue;
  dueDate: string;
  today: string;
}): ReportDeadline {
  if (input.status === "SUBMITTED") return "submitted";
  const daysLeft = daysBetween(input.today, input.dueDate);
  if (daysLeft < 0) return "overdue";
  if (daysLeft <= DUE_SOON_DAYS) return "due_soon";
  return "upcoming";
}
