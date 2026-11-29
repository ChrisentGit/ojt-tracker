import { describe, expect, it } from "vitest";
import { manilaDateTimeToUtc } from "@/lib/dates";
import { buildDtrSheet, type DtrSheetEntry } from "./dtr-sheet";

const at = (date: string, time: string) => manilaDateTimeToUtc(date, time);
const closed = (date: string, from: string, to: string, breakMinutes: number, minutes: number): DtrSheetEntry => ({
  date,
  timeIn: at(date, from),
  timeOut: at(date, to),
  breakMinutes,
  minutes,
  status: "CLOSED",
});

// Feb 1–7, 2027: Mon–Sun.
const period = { start: "2027-02-01", end: "2027-02-07" };
const base = {
  period,
  holidays: new Map([["2027-02-05", "Sample Holiday"]]),
  workDays: [1, 2, 3, 4, 5],
  credit: { maxDailyMinutes: 480, countOvertime: false },
};

describe("buildDtrSheet", () => {
  const sheet = buildDtrSheet({
    ...base,
    entries: [
      closed("2027-02-01", "08:00", "17:00", 60, 480),
      // Split shift, listed out of order on purpose.
      closed("2027-02-02", "13:00", "17:30", 0, 270),
      closed("2027-02-02", "08:00", "12:00", 0, 240),
      // 10h day → 2h over the cap.
      closed("2027-02-03", "08:00", "19:00", 60, 600),
      { date: "2027-02-04", timeIn: at("2027-02-04", "08:00"), timeOut: null, breakMinutes: 0, minutes: null, status: "NEEDS_FIX" },
      // Outside the period: ignored.
      closed("2027-02-08", "08:00", "17:00", 60, 480),
    ],
  });

  it("has one row per calendar day of the period", () => {
    expect(sheet.rows.map((r) => `${r.weekday} ${r.day}`)).toEqual([
      "Mon 1", "Tue 2", "Wed 3", "Thu 4", "Fri 5", "Sat 6", "Sun 7",
    ]);
  });

  it("lists each shift in Manila time, in time order", () => {
    expect(sheet.rows[0].shifts).toEqual([{ timeIn: "8:00 AM", timeOut: "5:00 PM" }]);
    expect(sheet.rows[1].shifts).toEqual([
      { timeIn: "8:00 AM", timeOut: "12:00 PM" },
      { timeIn: "1:00 PM", timeOut: "5:30 PM" },
    ]);
    expect(sheet.rows[3].shifts).toEqual([{ timeIn: "8:00 AM", timeOut: "—" }]);
  });

  it("credits hours with the daily cap and notes uncounted overtime", () => {
    expect(sheet.rows.map((r) => r.creditedMinutes)).toEqual([480, 480, 480, 0, 0, 0, 0]);
    expect(sheet.rows[1].remarks).toEqual(["+0h 30m not counted"]);
    expect(sheet.rows[2].remarks).toEqual(["+2h 0m not counted"]);
    expect(sheet.rows[2].breakMinutes).toBe(60);
  });

  it("notes missing time-outs, holidays and days off", () => {
    expect(sheet.rows[3].remarks).toEqual(["No time-out yet"]);
    expect(sheet.rows[4].remarks).toEqual(["Sample Holiday"]);
    expect(sheet.rows[5].remarks).toEqual(["Day off"]);
    expect(sheet.rows[6].remarks).toEqual(["Day off"]);
  });

  it("totals credited hours and present days", () => {
    expect(sheet.totalCreditedMinutes).toBe(1440);
    expect(sheet.daysPresent).toBe(3);
  });

  it("doesn't call a worked weekend a day off", () => {
    const weekend = buildDtrSheet({ ...base, entries: [closed("2027-02-06", "09:00", "12:00", 0, 180)] });
    expect(weekend.rows[5].remarks).toEqual([]);
    expect(weekend.rows[5].creditedMinutes).toBe(180);
  });
});
