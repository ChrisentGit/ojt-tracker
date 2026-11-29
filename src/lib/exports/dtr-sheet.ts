import {
  addDaysToDateString,
  formatDateOnlyLabel,
  formatInManila,
  formatMinutes,
  isoWeekday,
} from "@/lib/dates";
import { type CreditSettings, dailyTotals, sumCredited } from "@/lib/hours/compute";
import type { DtrPeriodRange } from "@/lib/reports/dtr-periods";

export type DtrSheetEntry = {
  /** Manila calendar date, `yyyy-MM-dd`. */
  date: string;
  timeIn: Date;
  timeOut: Date | null;
  breakMinutes: number;
  minutes: number | null;
  status: string;
};

export type DtrSheetRow = {
  date: string;
  /** "1" … "31". */
  day: string;
  /** "Mon" … "Sun". */
  weekday: string;
  /** One line per entry, in Manila time, e.g. { timeIn: "8:00 AM", timeOut: "5:00 PM" }. */
  shifts: { timeIn: string; timeOut: string }[];
  /** Total break minutes of the day's CLOSED entries. */
  breakMinutes: number;
  /** What counts (rules 8–9). 0 when nothing is credited. */
  creditedMinutes: number;
  /** Short notes: holiday name, day off, missing time-out, uncounted overtime. */
  remarks: string[];
};

export type DtrSheet = {
  period: DtrPeriodRange;
  rows: DtrSheetRow[];
  totalCreditedMinutes: number;
  /** Days with at least one credited minute. */
  daysPresent: number;
};

/**
 * One row per calendar day of a DTR period, for the printable DTR (Sprint 7).
 * Hours use the same credit rules as the rest of the app (`dailyTotals`): only CLOSED entries
 * count, capped at the daily max unless overtime counts.
 */
export function buildDtrSheet(input: {
  period: DtrPeriodRange;
  entries: readonly DtrSheetEntry[];
  /** Holiday name by date. */
  holidays: ReadonlyMap<string, string>;
  workDays: readonly number[];
  credit: CreditSettings;
}): DtrSheet {
  const { period, holidays, workDays } = input;
  const entries = input.entries
    .filter((e) => e.date >= period.start && e.date <= period.end)
    .sort((a, b) => a.timeIn.getTime() - b.timeIn.getTime());
  const totals = dailyTotals(entries, input.credit);

  const rows: DtrSheetRow[] = [];
  for (let date = period.start; date <= period.end; date = addDaysToDateString(date, 1)) {
    const dayEntries = entries.filter((e) => e.date === date);
    const total = totals.get(date);
    const remarks: string[] = [];

    const holiday = holidays.get(date);
    if (holiday) remarks.push(holiday);
    else if (!workDays.includes(isoWeekday(date)) && dayEntries.length === 0) remarks.push("Day off");
    if (dayEntries.some((e) => e.status !== "CLOSED")) remarks.push("No time-out yet");
    if (total && total.overtimeMinutes > 0) {
      remarks.push(`+${formatMinutes(total.overtimeMinutes)} not counted`);
    }

    rows.push({
      date,
      day: String(Number(date.slice(8, 10))),
      weekday: formatDateOnlyLabel(date, { weekday: "short" }),
      shifts: dayEntries.map((e) => ({
        timeIn: formatInManila(e.timeIn, "h:mm a"),
        timeOut: e.timeOut ? formatInManila(e.timeOut, "h:mm a") : "—",
      })),
      breakMinutes: dayEntries
        .filter((e) => e.status === "CLOSED")
        .reduce((sum, e) => sum + e.breakMinutes, 0),
      creditedMinutes: total?.creditedMinutes ?? 0,
      remarks,
    });
  }

  return {
    period,
    rows,
    totalCreditedMinutes: sumCredited(totals.values()),
    daysPresent: rows.filter((r) => r.creditedMinutes > 0).length,
  };
}
