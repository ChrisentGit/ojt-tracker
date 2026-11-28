import { describe, expect, it } from "vitest";
import { findMissingLogDates } from "@/lib/reports/missing-logs";
import { buildSampleLogs } from "@/lib/seed-data/sample-logs";
import { buildSampleEntries, sampleDates } from "@/lib/seed-data/sample-time";
import { summarizeHours } from "./summary";

const SETTINGS = {
  requiredHours: 486,
  workDays: [1, 2, 3, 4, 5],
  defaultDailyMinutes: 480,
  maxDailyMinutes: 480,
  countOvertime: false,
};
const CALENDAR = { workDays: SETTINGS.workDays, holidays: new Set<string>() };
const TODAY = "2027-03-01"; // a Monday

describe("sample data", () => {
  it("covers the 15 weekdays before today: Feb 8–26, 2027", () => {
    const dates = sampleDates(TODAY, CALENDAR);
    expect(dates).toHaveLength(15);
    expect(dates[0]).toBe("2027-02-08");
    expect(dates.at(-1)).toBe("2027-02-26");
  });

  it("logs the last two weeks except the absent day, leaving the first week missing", () => {
    const entries = buildSampleEntries(TODAY, CALENDAR).map((e) => ({ date: e.date, status: "CLOSED" }));
    const logs = buildSampleLogs(TODAY, CALENDAR);
    expect(logs).toHaveLength(9);
    expect(logs.every((log) => entries.some((e) => e.date === log.date))).toBe(true);
    expect(findMissingLogDates({ entries, logDates: logs.map((l) => l.date), today: TODAY })).toEqual([
      "2027-02-12",
      "2027-02-11",
      "2027-02-10",
      "2027-02-09",
      "2027-02-08",
    ]);
  });

  it("skips holidays when picking days", () => {
    const dates = sampleDates(TODAY, { ...CALENDAR, holidays: new Set(["2027-02-25"]) });
    expect(dates).not.toContain("2027-02-25");
    expect(dates[0]).toBe("2027-02-05");
  });
});

describe("summarizeHours: hand calculation for the sample data", () => {
  // Credited per sample day (8h cap, overtime off):
  //   12 normal days × 480 = 5760  (includes day 3: 600 raw → 480, day 12: 510 raw → 480)
  //   day 7 short = 240, day 10 absent = 0, day 13 manual = 450
  //   rendered = 5760 + 240 + 0 + 450 = 6450 min = 107h 30m
  //   uncounted overtime = 120 + 30 = 150 min
  //   required = 486h = 29160 min → remaining 22710, 6450/29160 = 22.1%
  // Last 10 work days (days 5–14): 480+480+240+480+480+0+480+480+450+480 = 4050 → 405/day
  //   22710 / 405 = 56.07 → 57 work days, counting from Mon Mar 1 (nothing credited yet)
  //   55 days = 11 weeks → Fri May 14; day 56 = Mon May 17; day 57 = Tue May 18, 2027
  const entries = buildSampleEntries(TODAY, CALENDAR).map((e) => ({
    date: e.date,
    status: "CLOSED",
    minutes: e.minutes,
  }));
  const summary = summarizeHours({ entries, settings: SETTINGS, holidays: CALENDAR.holidays, today: TODAY });

  it("matches rendered, remaining, percent and overtime", () => {
    expect(summary).toMatchObject({
      requiredMinutes: 29160,
      renderedMinutes: 6450,
      remainingMinutes: 22710,
      percent: 22.1,
      uncountedOvertimeMinutes: 150,
      weekMinutes: 0,
    });
  });

  it("matches the projected finish date", () => {
    expect(summary.projection).toEqual({
      done: false,
      finishDate: "2027-05-18",
      workDaysLeft: 57,
      average: { minutesPerDay: 405, basis: "history", daysUsed: 10 },
    });
  });

  it("counts this week's credited time", () => {
    const midweek = summarizeHours({
      entries,
      settings: SETTINGS,
      holidays: CALENDAR.holidays,
      today: "2027-02-24", // Wed of the last sample week (Feb 22–28)
    });
    // Sample days 10–14: absent 0 + 480 + split 480 (capped) + manual 450 + 480
    expect(midweek.weekMinutes).toBe(1890);
  });
});
