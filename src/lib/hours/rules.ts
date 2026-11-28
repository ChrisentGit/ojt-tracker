import { addDaysToDateString, manilaDateTimeToUtc, manilaDayEnd } from "@/lib/dates";
import { minutesBetween } from "./compute";

/** An entry may span at most this long (allows a forgotten clock-out fixed the next morning). */
export const MAX_ENTRY_SPAN_MINUTES = 24 * 60;

/** Pre-filled break on clock-out and when fixing an entry (a typical 1-hour lunch). */
export const DEFAULT_BREAK_MINUTES = 60;

/** The fields the time rules need; structural so the rules don't depend on Prisma. */
export type EntryLike = {
  id: string;
  /** The entry's Manila calendar date, `yyyy-MM-dd`. */
  date: string;
  timeIn: Date;
  timeOut: Date | null;
};

/**
 * Turns form values (Manila date + `HH:mm` times) into UTC instants. The entry's date is
 * the date of its time-in; a time-out at or before the time-in means the next day.
 */
export function resolveEntryTimes(
  date: string,
  timeIn: string,
  timeOut: string,
): { timeIn: Date; timeOut: Date } {
  const outDate = timeOut <= timeIn ? addDaysToDateString(date, 1) : date;
  return {
    timeIn: manilaDateTimeToUtc(date, timeIn),
    timeOut: manilaDateTimeToUtc(outDate, timeOut),
  };
}

/**
 * Checks a closed entry's times. Returns an error message, or null when valid.
 * Break minutes longer than the span are allowed: rule 4 clamps the result at 0.
 */
export function validateEntryTimes(
  entry: { timeIn: Date; timeOut: Date; breakMinutes: number },
  now: Date,
): string | null {
  const span = minutesBetween(entry.timeIn, entry.timeOut);
  if (span <= 0) return "Time out must be after time in";
  if (span >= MAX_ENTRY_SPAN_MINUTES) return "An entry can't be 24 hours or longer";
  if (entry.breakMinutes < 0) return "Break can't be negative";
  if (entry.timeOut > now) return "Time out can't be in the future";
  return null;
}

/**
 * The time range an entry occupies. An entry without a time-out (OPEN or NEEDS_FIX)
 * is treated as running until the end of its Manila day.
 */
export function entryInterval(entry: Pick<EntryLike, "date" | "timeIn" | "timeOut">) {
  return { start: entry.timeIn, end: entry.timeOut ?? manilaDayEnd(entry.date) };
}

/**
 * Rule 7: returns the first existing entry whose time range overlaps the candidate's,
 * or null. Touching ranges (one ends exactly when the next starts) don't overlap.
 * `candidate.id` (when editing) is skipped so an entry never overlaps itself.
 */
export function findOverlap<T extends EntryLike>(
  candidate: Omit<EntryLike, "id"> & { id?: string },
  existing: readonly T[],
): T | null {
  const a = entryInterval(candidate);
  for (const entry of existing) {
    if (entry.id === candidate.id) continue;
    const b = entryInterval(entry);
    if (a.start < b.end && b.start < a.end) return entry;
  }
  return null;
}

/**
 * Rule 6: an entry still OPEN after its Manila day has ended must become NEEDS_FIX.
 * `today` is the current Manila date (`yyyy-MM-dd`).
 */
export function isStaleOpenEntry(entry: { status: string; date: string }, today: string): boolean {
  return entry.status === "OPEN" && entry.date < today;
}

/** Rule 5: clocking in is blocked while another entry is OPEN. */
export function canClockIn(entries: readonly { status: string }[]): boolean {
  return !entries.some((entry) => entry.status === "OPEN");
}
