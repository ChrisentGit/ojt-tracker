import { addDaysToDateString, weekStartOf } from "@/lib/dates";
import { dailyTotals, progress, sumCredited, type CreditableEntry } from "./compute";
import { projectFinishDate, type Projection } from "./projection";

export type HoursSettings = {
  requiredHours: number;
  workDays: readonly number[];
  defaultDailyMinutes: number;
  maxDailyMinutes: number;
  countOvertime: boolean;
};

export type HoursSummary = {
  requiredMinutes: number;
  renderedMinutes: number;
  remainingMinutes: number;
  percent: number;
  /** Credited minutes in the Monday–Sunday week containing `today`. */
  weekMinutes: number;
  /** Time past the daily cap that wasn't credited (always 0 when overtime counts). */
  uncountedOvertimeMinutes: number;
  projection: Projection;
};

/** Everything the dashboard shows about hours, from raw entries (rules 8–10). */
export function summarizeHours(input: {
  entries: readonly CreditableEntry[];
  settings: HoursSettings;
  holidays: ReadonlySet<string>;
  today: string;
}): HoursSummary {
  const { entries, settings, holidays, today } = input;
  const totals = dailyTotals(entries, settings);
  const days = [...totals.values()];

  const { requiredMinutes, renderedMinutes, remainingMinutes, percent } = progress(
    sumCredited(days),
    settings.requiredHours,
  );
  const weekStart = weekStartOf(today);
  const weekMinutes = sumCredited(days, { from: weekStart, to: addDaysToDateString(weekStart, 6) });

  const creditedByDate = new Map(days.map((d) => [d.date, d.creditedMinutes]));
  const firstEntryDate = days.reduce<string | null>(
    (first, d) => (first === null || d.date < first ? d.date : first),
    null,
  );

  return {
    requiredMinutes,
    renderedMinutes,
    remainingMinutes,
    percent,
    weekMinutes,
    uncountedOvertimeMinutes: days.reduce((sum, d) => sum + d.overtimeMinutes, 0),
    projection: projectFinishDate({
      remainingMinutes,
      creditedByDate,
      firstEntryDate,
      calendar: { workDays: settings.workDays, holidays },
      defaultDailyMinutes: settings.defaultDailyMinutes,
      today,
    }),
  };
}
