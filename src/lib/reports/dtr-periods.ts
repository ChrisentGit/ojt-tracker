import { addDaysToDateString, formatDateOnlyLabel } from "@/lib/dates";
import { type CreditSettings, type CreditableEntry, dailyTotals, sumCredited } from "@/lib/hours/compute";
import { formatWeekRange } from "@/lib/reports/weeks";

export type DtrPeriodType = "MONTHLY" | "SEMI_MONTHLY";

/** One DTR sheet's date range, both ends inclusive (`yyyy-MM-dd`). */
export type DtrPeriodRange = { start: string; end: string };

/** The last day (`yyyy-MM-dd`) of the month containing `value`. */
function monthEnd(value: string): string {
  const [y, m] = value.split("-").map(Number);
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `${value.slice(0, 8)}${String(lastDay).padStart(2, "0")}`;
}

/**
 * Rule 20: the period containing `date`. MONTHLY = the calendar month;
 * SEMI_MONTHLY = the 1st–15th or the 16th–end of the month.
 */
export function dtrPeriodContaining(date: string, type: DtrPeriodType): DtrPeriodRange {
  const monthStart = `${date.slice(0, 8)}01`;
  if (type === "MONTHLY") return { start: monthStart, end: monthEnd(date) };
  const day = Number(date.slice(8, 10));
  return day <= 15
    ? { start: monthStart, end: `${date.slice(0, 8)}15` }
    : { start: `${date.slice(0, 8)}16`, end: monthEnd(date) };
}

/**
 * Every DTR period from the one containing the OJT start date through the current one
 * (or the end-date period if OJT is already over), oldest first. Same range as the weeks list.
 */
export function listDtrPeriods(input: {
  ojtStartDate: string;
  expectedEndDate?: string | null;
  today: string;
  type: DtrPeriodType;
}): DtrPeriodRange[] {
  const { ojtStartDate, expectedEndDate, today, type } = input;
  const last = expectedEndDate && expectedEndDate < today ? expectedEndDate : today;
  const periods: DtrPeriodRange[] = [];
  for (let date = ojtStartDate; date <= last; ) {
    const period = dtrPeriodContaining(date, type);
    periods.push(period);
    date = addDaysToDateString(period.end, 1);
  }
  return periods;
}

export const dtrPeriodKey = (p: DtrPeriodRange) => `${p.start}_${p.end}`;

/** "February 2027" for a whole month, otherwise the range, e.g. "Feb 1–15, 2027". */
export function formatDtrPeriod(period: DtrPeriodRange): string {
  if (period.start.endsWith("-01") && period.end === monthEnd(period.start)) {
    return formatDateOnlyLabel(period.start, { month: "long", year: "numeric" });
  }
  return formatWeekRange(period.start, period.end);
}

type MarkTimes = { printedAt: Date | null; signedAt: Date | null };

export type DtrPeriodMark = DtrPeriodRange & MarkTimes;

/**
 * Applies a "printed" / "signed" toggle. Signing also marks it printed, and un-printing clears
 * the signature, so a sheet is never "signed but not printed". Re-marking keeps the original time.
 */
export function applyDtrMark(
  current: MarkTimes,
  change: { mark: "printed" | "signed"; done: boolean; now: Date },
): MarkTimes {
  const { mark, done, now } = change;
  if (mark === "printed") {
    return done
      ? { printedAt: current.printedAt ?? now, signedAt: current.signedAt }
      : { printedAt: null, signedAt: null };
  }
  return done
    ? { printedAt: current.printedAt ?? now, signedAt: current.signedAt ?? now }
    : { printedAt: current.printedAt, signedAt: null };
}

export type DtrPeriodSummary = DtrPeriodMark & {
  /** Credited minutes from CLOSED entries in the period (rules 8–9). */
  creditedMinutes: number;
  /** Distinct dates with any time entry. */
  workedDays: number;
  /** The period has ended (its last day is before today). */
  isPast: boolean;
  /** Rule 20 reminder: a past period with time entries that isn't signed yet. */
  needsSignature: boolean;
};

/**
 * Joins the generated periods with their saved printed/signed marks and time entries.
 * Marks whose range doesn't match a period (e.g. after switching MONTHLY ↔ SEMI_MONTHLY) are ignored.
 */
export function summarizeDtrPeriods(input: {
  periods: readonly DtrPeriodRange[];
  marks: readonly DtrPeriodMark[];
  entries: readonly CreditableEntry[];
  credit: CreditSettings;
  today: string;
}): DtrPeriodSummary[] {
  const marks = new Map(input.marks.map((m) => [dtrPeriodKey(m), m]));
  const totals = dailyTotals(input.entries, input.credit);
  const entryDates = new Set(input.entries.map((e) => e.date));

  return input.periods.map((period) => {
    const mark = marks.get(dtrPeriodKey(period));
    const inPeriod = (date: string) => date >= period.start && date <= period.end;
    const workedDays = [...entryDates].filter(inPeriod).length;
    const isPast = period.end < input.today;
    const signedAt = mark?.signedAt ?? null;
    return {
      ...period,
      printedAt: mark?.printedAt ?? null,
      signedAt,
      creditedMinutes: sumCredited(totals.values(), { from: period.start, to: period.end }),
      workedDays,
      isPast,
      needsSignature: isPast && workedDays > 0 && !signedAt,
    };
  });
}
