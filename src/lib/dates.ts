import { formatInTimeZone } from "date-fns-tz";

/** All dates are displayed in this zone; storage is always UTC (PLAN.md §3 rule 2). */
export const APP_TIME_ZONE = "Asia/Manila";

/** Formats integer minutes as `Xh Ym` for display (PLAN.md §3 rule 3). */
export function formatMinutes(totalMinutes: number): string {
  if (!Number.isInteger(totalMinutes)) {
    throw new RangeError(`Durations must be integer minutes, got ${totalMinutes}`);
  }
  const sign = totalMinutes < 0 ? "-" : "";
  const abs = Math.abs(totalMinutes);
  return `${sign}${Math.floor(abs / 60)}h ${abs % 60}m`;
}

/** The Manila calendar date (`yyyy-MM-dd`) of a UTC instant. */
export function toManilaDateString(instant: Date): string {
  return formatInTimeZone(instant, APP_TIME_ZONE, "yyyy-MM-dd");
}

/** Formats a UTC instant in Manila time using a date-fns pattern. */
export function formatInManila(instant: Date, pattern: string): string {
  return formatInTimeZone(instant, APP_TIME_ZONE, pattern);
}
