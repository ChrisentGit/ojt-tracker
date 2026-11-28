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

/** Minimal entry shape for daily totals; structural so it works with Prisma rows or test data. */
export type CreditableEntry = {
  /** Manila calendar date, `yyyy-MM-dd`. Overnight entries count fully toward this date. */
  date: string;
  status: string;
  minutes: number | null;
};

export type CreditSettings = { maxDailyMinutes: number; countOvertime: boolean };

export type DayTotal = {
  date: string;
  /** Sum of the day's CLOSED entry minutes. */
  rawMinutes: number;
  /** What counts toward rendered hours (rule 8). */
  creditedMinutes: number;
  /** Time past the cap that is shown but not counted (0 when overtime counts). */
  overtimeMinutes: number;
};

/** Rule 8: a day's credited minutes are capped at `maxDailyMinutes` unless overtime counts. */
export function creditDay(rawMinutes: number, settings: CreditSettings): number {
  return settings.countOvertime ? rawMinutes : Math.min(rawMinutes, settings.maxDailyMinutes);
}

/**
 * Per-day totals from CLOSED entries only (rule 9); OPEN and NEEDS_FIX entries never count.
 * Keyed by date (`yyyy-MM-dd`).
 */
export function dailyTotals(
  entries: readonly CreditableEntry[],
  settings: CreditSettings,
): Map<string, DayTotal> {
  const raw = new Map<string, number>();
  for (const entry of entries) {
    if (entry.status !== "CLOSED" || entry.minutes === null) continue;
    raw.set(entry.date, (raw.get(entry.date) ?? 0) + entry.minutes);
  }

  const totals = new Map<string, DayTotal>();
  for (const [date, rawMinutes] of raw) {
    const creditedMinutes = creditDay(rawMinutes, settings);
    totals.set(date, {
      date,
      rawMinutes,
      creditedMinutes,
      overtimeMinutes: rawMinutes - creditedMinutes,
    });
  }
  return totals;
}

/** Sums credited minutes, optionally only for dates in `[from, to]` (inclusive). */
export function sumCredited(
  totals: Iterable<DayTotal>,
  range?: { from: string; to: string },
): number {
  let sum = 0;
  for (const day of totals) {
    if (range && (day.date < range.from || day.date > range.to)) continue;
    sum += day.creditedMinutes;
  }
  return sum;
}

/** Rendered vs. required. `percent` has one decimal and never exceeds 100. */
export function progress(renderedMinutes: number, requiredHours: number) {
  const requiredMinutes = requiredHours * 60;
  const remainingMinutes = Math.max(0, requiredMinutes - renderedMinutes);
  const percent =
    requiredMinutes === 0 ? 100 : Math.min(100, Math.floor((renderedMinutes / requiredMinutes) * 1000) / 10);
  return { requiredMinutes, renderedMinutes, remainingMinutes, percent };
}
