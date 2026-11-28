const MS_PER_MINUTE = 60_000;

/** Whole minutes between two instants (partial minutes are dropped). */
export function minutesBetween(start: Date, end: Date): number {
  return Math.floor((end.getTime() - start.getTime()) / MS_PER_MINUTE);
}

/**
 * Worked minutes of one entry (PLAN.md §3 rule 4):
 * `(timeOut − timeIn) − breakMinutes`, clamped at 0. Always an integer.
 */
export function computeEntryMinutes(timeIn: Date, timeOut: Date, breakMinutes: number): number {
  return Math.max(0, minutesBetween(timeIn, timeOut) - breakMinutes);
}
