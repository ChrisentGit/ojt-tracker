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

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** True if `value` is a real calendar date in `yyyy-MM-dd` form. */
export function isDateOnlyString(value: string): boolean {
  const match = DATE_ONLY.exec(value);
  if (!match) return false;
  const [, y, m, d] = match.map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/**
 * Converts `yyyy-MM-dd` (a Manila calendar date) into the Date Prisma expects for a
 * `@db.Date` column: midnight UTC of that same calendar date.
 */
export function parseDateOnly(value: string): Date {
  if (!isDateOnlyString(value)) {
    throw new RangeError(`Expected a yyyy-MM-dd date, got "${value}"`);
  }
  return new Date(`${value}T00:00:00.000Z`);
}

/** Inverse of `parseDateOnly`: a `@db.Date` value back to `yyyy-MM-dd`. */
export function formatDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Formats a UTC instant in Manila time using a date-fns pattern. */
export function formatInManila(instant: Date, pattern: string): string {
  return formatInTimeZone(instant, APP_TIME_ZONE, pattern);
}
