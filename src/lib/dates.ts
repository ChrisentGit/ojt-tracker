import { formatInTimeZone, fromZonedTime } from "date-fns-tz";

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

/**
 * Formats a `yyyy-MM-dd` calendar date for display, e.g. "Mon, Feb 15".
 * Formatted in UTC because `parseDateOnly` gives midnight UTC of that same date.
 */
export function formatDateOnlyLabel(
  value: string,
  options: Intl.DateTimeFormatOptions = { weekday: "short", month: "short", day: "numeric" },
): string {
  return parseDateOnly(value).toLocaleDateString("en-US", { ...options, timeZone: "UTC" });
}

/** Formats a UTC instant in Manila time using a date-fns pattern. */
export function formatInManila(instant: Date, pattern: string): string {
  return formatInTimeZone(instant, APP_TIME_ZONE, pattern);
}

/** Adds whole days to a `yyyy-MM-dd` date (calendar arithmetic, no time zone involved). */
export function addDaysToDateString(value: string, days: number): string {
  const date = parseDateOnly(value);
  date.setUTCDate(date.getUTCDate() + days);
  return formatDateOnly(date);
}

/** ISO weekday of a `yyyy-MM-dd` date: 1 = Monday … 7 = Sunday (matches `Settings.workDays`). */
export function isoWeekday(value: string): number {
  const day = parseDateOnly(value).getUTCDay();
  return day === 0 ? 7 : day;
}

/** The Monday (`yyyy-MM-dd`) of the Monday–Sunday week containing `value` (PLAN.md §3 rule 12). */
export function weekStartOf(value: string): string {
  return addDaysToDateString(value, 1 - isoWeekday(value));
}

const TIME_OF_DAY = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** True if `value` is a 24-hour `HH:mm` time. */
export function isTimeOfDayString(value: string): boolean {
  return TIME_OF_DAY.test(value);
}

/** The UTC instant of a Manila wall-clock time (`date` = `yyyy-MM-dd`, `time` = `HH:mm`). */
export function manilaDateTimeToUtc(date: string, time: string): Date {
  if (!isDateOnlyString(date) || !isTimeOfDayString(time)) {
    throw new RangeError(`Expected yyyy-MM-dd and HH:mm, got "${date}" "${time}"`);
  }
  return fromZonedTime(`${date}T${time}:00`, APP_TIME_ZONE);
}

/** The UTC instant when the Manila day `value` ends (= midnight starting the next day). */
export function manilaDayEnd(value: string): Date {
  return manilaDateTimeToUtc(addDaysToDateString(value, 1), "00:00");
}

/** Whole calendar days from `from` to `to` (both `yyyy-MM-dd`); negative if `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  return Math.round((parseDateOnly(to).getTime() - parseDateOnly(from).getTime()) / 86_400_000);
}
