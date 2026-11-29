import { daysBetween, formatDateOnlyLabel, weekStartOf } from "@/lib/dates";
import { type DtrPeriodRange, formatDtrPeriod } from "@/lib/reports/dtr-periods";
import {
  REPORT_STATUS_LABELS,
  type ReportStatusValue,
  reportDeadline,
} from "@/lib/reports/status";
import { formatWeekRange } from "@/lib/reports/weeks";

export type AttentionKind =
  | "NEEDS_FIX"
  | "REPORT_OVERDUE"
  | "REPORT_DUE_SOON"
  | "MISSING_LOG"
  | "DTR_UNSIGNED";

export type AttentionItem = {
  kind: AttentionKind;
  /** Unique within the list (React key). */
  key: string;
  title: string;
  detail: string;
  href: string;
  /** urgent = act now, warning = soon, info = catch up when you can. */
  tone: "urgent" | "warning" | "info";
};

/** At this many past missing days, they collapse into one item linking to the missing-days list. */
export const MISSING_LOG_GROUP_AT = 4;

export type AttentionInput = {
  today: string;
  /** Dates (`yyyy-MM-dd`) of NEEDS_FIX entries (rule 6). */
  needsFixDates: readonly string[];
  /** Listed OJT weeks with their status and due date (rules 12–15). */
  reportWeeks: readonly {
    weekNumber: number;
    weekStart: string;
    weekEnd: string;
    status: ReportStatusValue;
    dueDate: string;
  }[];
  /** Rule 11, from `findMissingLogDates`. */
  missingLogDates: readonly string[];
  /** Past periods that still need a signature (rule 20). */
  unsignedPeriods: readonly (DtrPeriodRange & { printedAt: Date | null })[];
};

const day = (date: string) => formatDateOnlyLabel(date);

function dueIn(dueDate: string, today: string): string {
  const daysLeft = daysBetween(today, dueDate);
  if (daysLeft === 0) return "today";
  if (daysLeft === 1) return "tomorrow";
  return formatDateOnlyLabel(dueDate, { weekday: "long" });
}

/**
 * The dashboard's "Needs attention" list, most urgent first:
 * NEEDS_FIX entries → overdue reports → reports due soon → missing logs → unsigned DTR periods.
 * Within each group, oldest first. Empty when everything is caught up.
 */
export function buildAttentionItems(input: AttentionInput): AttentionItem[] {
  const { today } = input;
  const byDate = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

  const needsFix: AttentionItem[] = [...new Set(input.needsFixDates)].sort(byDate).map((date) => ({
    kind: "NEEDS_FIX",
    key: `fix-${date}`,
    title: `Set the time-out for ${day(date)}`,
    detail: "Left open overnight, so it doesn't count yet.",
    href: `/time?week=${weekStartOf(date)}`,
    tone: "urgent",
  }));

  const overdue: AttentionItem[] = [];
  const dueSoon: AttentionItem[] = [];
  const weeks = [...input.reportWeeks].sort((a, b) => byDate(a.weekStart, b.weekStart));
  for (const week of weeks) {
    const deadline = reportDeadline({ status: week.status, dueDate: week.dueDate, today });
    const href = `/reports/${week.weekStart}`;
    const status = REPORT_STATUS_LABELS[week.status];
    if (deadline === "overdue") {
      overdue.push({
        kind: "REPORT_OVERDUE",
        key: `overdue-${week.weekStart}`,
        title: `Week ${week.weekNumber} report is overdue`,
        detail: `Was due ${day(week.dueDate)} · ${status}`,
        href,
        tone: "urgent",
      });
    } else if (deadline === "due_soon") {
      dueSoon.push({
        kind: "REPORT_DUE_SOON",
        key: `due-${week.weekStart}`,
        title: `Week ${week.weekNumber} report is due ${dueIn(week.dueDate, today)}`,
        detail: `${formatWeekRange(week.weekStart, week.weekEnd)} · ${status}`,
        href,
        tone: "warning",
      });
    }
  }

  const missing: AttentionItem[] = [];
  const pastMissing = input.missingLogDates.filter((d) => d < today).sort(byDate);
  if (pastMissing.length >= MISSING_LOG_GROUP_AT) {
    missing.push({
      kind: "MISSING_LOG",
      key: "missing-logs",
      title: `${pastMissing.length} days have no daily log`,
      detail: `Oldest: ${day(pastMissing[0])}`,
      href: "/logs",
      tone: "info",
    });
  } else {
    for (const date of pastMissing) {
      missing.push({
        kind: "MISSING_LOG",
        key: `log-${date}`,
        title: `Write the log for ${day(date)}`,
        detail: "You have hours that day but no daily log.",
        href: `/logs?date=${date}`,
        tone: "info",
      });
    }
  }
  if (input.missingLogDates.includes(today)) {
    missing.push({
      kind: "MISSING_LOG",
      key: `log-${today}`,
      title: "Log today",
      detail: "You have hours today but no daily log yet.",
      href: `/logs?date=${today}`,
      tone: "warning",
    });
  }

  const unsigned: AttentionItem[] = [...input.unsignedPeriods]
    .sort((a, b) => byDate(a.start, b.start))
    .map((period) => ({
      kind: "DTR_UNSIGNED",
      key: `dtr-${period.start}_${period.end}`,
      title: `Get the ${formatDtrPeriod(period)} DTR signed`,
      detail: period.printedAt
        ? "Printed, waiting for your supervisor's signature."
        : "Not printed yet.",
      href: "/time/dtr",
      tone: "info",
    }));

  return [...needsFix, ...overdue, ...dueSoon, ...missing, ...unsigned];
}
