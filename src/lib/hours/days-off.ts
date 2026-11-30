import { isoWeekday } from "@/lib/dates";

/**
 * Holidays and days off share the `Holiday` table: a date plus a reason ("Independence Day",
 * "No work / suspended", "Leave"). Either way the date is not a work day, so the projection
 * skips it (rule 10) and the DTR prints the reason in Remarks. Hours logged on it still count.
 */
export type DayOff = { id: string; date: string; reason: string };

export type DayKind =
  /** A scheduled work day. */
  | { kind: "work" }
  /** Not in `workDays` (usually the weekend). */
  | { kind: "rest" }
  /** A holiday or day off; wins over `rest` so a Saturday holiday still shows its name. */
  | { kind: "off"; reason: string };

export function dayKind(
  date: string,
  calendar: { workDays: readonly number[]; daysOff: ReadonlyMap<string, string> },
): DayKind {
  const reason = calendar.daysOff.get(date);
  if (reason !== undefined) return { kind: "off", reason };
  return calendar.workDays.includes(isoWeekday(date)) ? { kind: "work" } : { kind: "rest" };
}

/** Upcoming (today onward, soonest first) and past (most recent first). */
export function splitDaysOff<T extends { date: string }>(
  items: readonly T[],
  today: string,
): { upcoming: T[]; past: T[] } {
  const upcoming = items.filter((item) => item.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  const past = items.filter((item) => item.date < today).sort((a, b) => b.date.localeCompare(a.date));
  return { upcoming, past };
}

/** Quick picks in the add dialog; any other text is fine too. */
export const DAY_OFF_REASONS = ["Holiday", "No work / suspended", "Leave"] as const;
