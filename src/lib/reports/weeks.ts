import { addDaysToDateString, daysBetween, isDateOnlyString, parseDateOnly, weekStartOf } from "@/lib/dates";

export type OjtWeek = {
  /** Week 1 is the Monday–Sunday week containing the OJT start date (rule 12). */
  weekNumber: number;
  /** Monday, `yyyy-MM-dd`. */
  weekStart: string;
  /** Sunday, `yyyy-MM-dd`. */
  weekEnd: string;
};

function toWeek(weekStart: string, firstWeekStart: string): OjtWeek {
  return {
    weekNumber: daysBetween(firstWeekStart, weekStart) / 7 + 1,
    weekStart,
    weekEnd: addDaysToDateString(weekStart, 6),
  };
}

type WeekRange = {
  ojtStartDate: string;
  /** Optional: weeks stop at the week containing this date. */
  expectedEndDate?: string | null;
  today: string;
};

/** The last week to list: the current week, or the end-date week if OJT is already over. */
function lastWeekStart({ expectedEndDate, today }: WeekRange): string {
  const last = expectedEndDate && expectedEndDate < today ? expectedEndDate : today;
  return weekStartOf(last);
}

/** All OJT weeks from week 1 through the current week (future weeks aren't listed), oldest first. */
export function listOjtWeeks(range: WeekRange): OjtWeek[] {
  const first = weekStartOf(range.ojtStartDate);
  const last = lastWeekStart(range);
  const weeks: OjtWeek[] = [];
  for (let start = first; start <= last; start = addDaysToDateString(start, 7)) {
    weeks.push(toWeek(start, first));
  }
  return weeks;
}

/** The OJT week starting on `weekStart`, or null if it isn't a listed week's Monday. */
export function findOjtWeek(weekStart: string, range: WeekRange): OjtWeek | null {
  if (!isDateOnlyString(weekStart) || weekStartOf(weekStart) !== weekStart) return null;
  const first = weekStartOf(range.ojtStartDate);
  if (weekStart < first || weekStart > lastWeekStart(range)) return null;
  return toWeek(weekStart, first);
}

/** "Feb 8–14, 2027", "Mar 29 – Apr 4, 2027", or "Dec 28, 2026 – Jan 3, 2027". */
export function formatWeekRange(weekStart: string, weekEnd: string): string {
  const start = parseDateOnly(weekStart);
  const end = parseDateOnly(weekEnd);
  const fmt = (date: Date, options: Intl.DateTimeFormatOptions) =>
    date.toLocaleDateString("en-US", { ...options, timeZone: "UTC" });

  if (start.getUTCFullYear() !== end.getUTCFullYear()) {
    const full = { month: "short", day: "numeric", year: "numeric" } as const;
    return `${fmt(start, full)} – ${fmt(end, full)}`;
  }
  const year = end.getUTCFullYear();
  if (start.getUTCMonth() !== end.getUTCMonth()) {
    const md = { month: "short", day: "numeric" } as const;
    return `${fmt(start, md)} – ${fmt(end, md)}, ${year}`;
  }
  return `${fmt(start, { month: "short" })} ${start.getUTCDate()}–${end.getUTCDate()}, ${year}`;
}
