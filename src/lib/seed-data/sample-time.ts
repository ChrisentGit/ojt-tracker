import { addDaysToDateString } from "@/lib/dates";
import { computeEntryMinutes } from "@/lib/hours/compute";
import { isWorkDay, type WorkCalendar } from "@/lib/hours/projection";
import { resolveEntryTimes } from "@/lib/hours/rules";

/** Marks sample rows so `npm run db:seed:sample` can replace them without touching real ones. */
export const SAMPLE_NOTE = "[sample]";

export const SAMPLE_WORK_DAYS = 15; // 3 weeks of Mon–Fri

type Shift = { timeIn: string; timeOut: string; breakMinutes: number; manual?: boolean };

/**
 * One pattern per sample work day, oldest first. With an 8h cap and overtime off:
 * day 3 = 10h raw (2h OT not credited), day 7 = 4h short day, day 10 = absent,
 * day 12 = split shift 8h 30m (30m OT), day 13 = manual 7h 30m, every other day = 8h.
 */
const PATTERN: Shift[][] = Array.from({ length: SAMPLE_WORK_DAYS }, (_, i) => {
  switch (i) {
    case 3:
      return [{ timeIn: "08:00", timeOut: "19:00", breakMinutes: 60 }];
    case 7:
      return [{ timeIn: "08:00", timeOut: "12:00", breakMinutes: 0 }];
    case 10:
      return [];
    case 12:
      return [
        { timeIn: "08:00", timeOut: "12:00", breakMinutes: 0 },
        { timeIn: "13:00", timeOut: "17:30", breakMinutes: 0 },
      ];
    case 13:
      return [{ timeIn: "08:30", timeOut: "17:00", breakMinutes: 60, manual: true }];
    default:
      return [{ timeIn: "08:00", timeOut: "17:00", breakMinutes: 60 }];
  }
});

export type SampleEntry = {
  date: string;
  timeIn: Date;
  timeOut: Date;
  breakMinutes: number;
  minutes: number;
  source: "CLOCK" | "MANUAL";
};

/** The last 15 work days before `today` (skipping holidays), oldest first. */
export function sampleDates(today: string, calendar: WorkCalendar): string[] {
  const dates: string[] = [];
  let date = addDaysToDateString(today, -1);
  while (dates.length < SAMPLE_WORK_DAYS) {
    if (isWorkDay(date, calendar)) dates.unshift(date);
    date = addDaysToDateString(date, -1);
  }
  return dates;
}

/** Closed sample entries for the 15 work days ending yesterday. Pure, so tests can check it. */
export function buildSampleEntries(today: string, calendar: WorkCalendar): SampleEntry[] {
  return sampleDates(today, calendar).flatMap((date, i) =>
    PATTERN[i].map((shift) => {
      const { timeIn, timeOut } = resolveEntryTimes(date, shift.timeIn, shift.timeOut);
      return {
        date,
        timeIn,
        timeOut,
        breakMinutes: shift.breakMinutes,
        minutes: computeEntryMinutes(timeIn, timeOut, shift.breakMinutes),
        source: shift.manual ? "MANUAL" : "CLOCK",
      } satisfies SampleEntry;
    }),
  );
}
