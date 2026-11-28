import { addDaysToDateString, isoWeekday } from "@/lib/dates";

/** How many recent work days the average uses (rule 10). */
export const PROJECTION_WINDOW_DAYS = 10;

/** Stops the forward count on impossible inputs (about 20 years of days). */
const MAX_DAYS_TO_SCAN = 7300;

export type WorkCalendar = {
  /** ISO weekdays, 1 = Monday … 7 = Sunday (`Settings.workDays`). */
  workDays: readonly number[];
  /** Holiday dates (`yyyy-MM-dd`); never counted as work days. */
  holidays: ReadonlySet<string>;
};

export function isWorkDay(date: string, calendar: WorkCalendar): boolean {
  return calendar.workDays.includes(isoWeekday(date)) && !calendar.holidays.has(date);
}

export type AverageResult = {
  /** Integer minutes per work day used for the projection. */
  minutesPerDay: number;
  /** `history` = from recent work days; `default` = `defaultDailyMinutes` fallback. */
  basis: "history" | "default";
  /** How many work days the average covers (0 for the fallback). */
  daysUsed: number;
};

/**
 * Average credited minutes over the last 10 work days (rule 10).
 * - The window ends yesterday (today is still in progress).
 * - It never reaches before the first day with an entry, so days before OJT started
 *   don't drag the average down; work days with no entries after that count as 0.
 * - No history, or an average of 0, falls back to `defaultDailyMinutes`.
 */
export function averageRecentMinutes(input: {
  creditedByDate: ReadonlyMap<string, number>;
  firstEntryDate: string | null;
  calendar: WorkCalendar;
  defaultDailyMinutes: number;
  today: string;
}): AverageResult {
  const fallback: AverageResult = {
    minutesPerDay: input.defaultDailyMinutes,
    basis: "default",
    daysUsed: 0,
  };
  const { firstEntryDate } = input;
  if (!firstEntryDate) return fallback;

  const window: number[] = [];
  let date = addDaysToDateString(input.today, -1);
  while (date >= firstEntryDate && window.length < PROJECTION_WINDOW_DAYS) {
    if (isWorkDay(date, input.calendar)) window.push(input.creditedByDate.get(date) ?? 0);
    date = addDaysToDateString(date, -1);
  }

  if (window.length === 0) return fallback;
  const minutesPerDay = Math.round(window.reduce((sum, m) => sum + m, 0) / window.length);
  if (minutesPerDay <= 0) return fallback;
  return { minutesPerDay, basis: "history", daysUsed: window.length };
}

export type Projection =
  | { done: true }
  | {
      done: false;
      /** The work day the running total reaches the required hours, or null if never. */
      finishDate: string | null;
      workDaysLeft: number;
      average: AverageResult;
    };

/**
 * Rule 10: projected finish date. Counts forward over work days (skipping holidays),
 * adding the recent average each day until the remaining minutes are covered.
 * Counting starts today if today is a work day with nothing credited yet, else tomorrow.
 */
export function projectFinishDate(input: {
  remainingMinutes: number;
  creditedByDate: ReadonlyMap<string, number>;
  firstEntryDate: string | null;
  calendar: WorkCalendar;
  defaultDailyMinutes: number;
  today: string;
}): Projection {
  if (input.remainingMinutes <= 0) return { done: true };

  const average = averageRecentMinutes(input);
  const { calendar, today } = input;
  const todayCounts = isWorkDay(today, calendar) && (input.creditedByDate.get(today) ?? 0) === 0;

  let remaining = input.remainingMinutes;
  let workDaysLeft = 0;
  let date = todayCounts ? today : addDaysToDateString(today, 1);
  for (let scanned = 0; scanned < MAX_DAYS_TO_SCAN; scanned++) {
    if (isWorkDay(date, calendar)) {
      workDaysLeft++;
      remaining -= average.minutesPerDay;
      if (remaining <= 0) return { done: false, finishDate: date, workDaysLeft, average };
    }
    date = addDaysToDateString(date, 1);
  }
  return { done: false, finishDate: null, workDaysLeft, average };
}
