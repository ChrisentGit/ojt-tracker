import { describe, expect, it } from "vitest";
import { averageRecentMinutes, isWorkDay, projectFinishDate } from "./projection";

const MON_FRI = { workDays: [1, 2, 3, 4, 5], holidays: new Set<string>() };
// Jan 2027: Mon 11, Tue 12, Wed 13, Thu 14, Fri 15, Sat 16, Sun 17, Mon 18, Tue 19
const base = {
  creditedByDate: new Map<string, number>(),
  firstEntryDate: null,
  calendar: MON_FRI,
  defaultDailyMinutes: 480,
};

describe("isWorkDay", () => {
  it("uses the work-day setting and skips holidays", () => {
    expect(isWorkDay("2027-01-15", MON_FRI)).toBe(true);
    expect(isWorkDay("2027-01-16", MON_FRI)).toBe(false); // Saturday
    expect(isWorkDay("2027-01-15", { ...MON_FRI, holidays: new Set(["2027-01-15"]) })).toBe(false);
  });
});

describe("averageRecentMinutes", () => {
  it("falls back to defaultDailyMinutes with no history", () => {
    expect(averageRecentMinutes({ ...base, today: "2027-01-15" })).toEqual({
      minutesPerDay: 480,
      basis: "default",
      daysUsed: 0,
    });
  });

  it("averages work days since the first entry, ending yesterday", () => {
    const result = averageRecentMinutes({
      ...base,
      creditedByDate: new Map([
        ["2027-01-13", 480],
        ["2027-01-14", 240],
        ["2027-01-15", 999], // today: ignored
      ]),
      firstEntryDate: "2027-01-13",
      today: "2027-01-15",
    });
    expect(result).toEqual({ minutesPerDay: 360, basis: "history", daysUsed: 2 });
  });

  it("counts work days without entries as 0 and skips weekends", () => {
    const result = averageRecentMinutes({
      ...base,
      creditedByDate: new Map([
        ["2027-01-14", 480],
        ["2027-01-18", 480],
      ]),
      firstEntryDate: "2027-01-14",
      today: "2027-01-19",
    });
    // Thu 14 = 480, Fri 15 = 0 (absent), Sat/Sun skipped, Mon 18 = 480
    expect(result).toEqual({ minutesPerDay: 320, basis: "history", daysUsed: 3 });
  });

  it("uses at most the last 10 work days", () => {
    const creditedByDate = new Map<string, number>();
    // Two weeks of 4h days, then two weeks of 8h days: only the 8h days should count.
    const weeks = ["2027-01-04", "2027-01-11", "2027-01-18", "2027-01-25"];
    weeks.forEach((monday, w) => {
      for (let d = 0; d < 5; d++) {
        const date = new Date(`${monday}T00:00:00Z`);
        date.setUTCDate(date.getUTCDate() + d);
        creditedByDate.set(date.toISOString().slice(0, 10), w < 2 ? 240 : 480);
      }
    });
    const result = averageRecentMinutes({
      ...base,
      creditedByDate,
      firstEntryDate: "2027-01-04",
      today: "2027-02-01",
    });
    expect(result).toEqual({ minutesPerDay: 480, basis: "history", daysUsed: 10 });
  });

  it("falls back when every recent work day is 0", () => {
    const result = averageRecentMinutes({
      ...base,
      creditedByDate: new Map([["2027-01-11", 0]]),
      firstEntryDate: "2027-01-11",
      today: "2027-01-14",
    });
    expect(result.basis).toBe("default");
  });
});

describe("projectFinishDate (rule 10)", () => {
  it("is done when nothing remains", () => {
    expect(projectFinishDate({ ...base, remainingMinutes: 0, today: "2027-01-15" })).toEqual({
      done: true,
    });
  });

  it("counts today when it's a work day with nothing credited, then skips the weekend", () => {
    const result = projectFinishDate({ ...base, remainingMinutes: 960, today: "2027-01-15" });
    expect(result).toMatchObject({ done: false, finishDate: "2027-01-18", workDaysLeft: 2 });
  });

  it("starts tomorrow when today already has credited time", () => {
    const result = projectFinishDate({
      ...base,
      creditedByDate: new Map([["2027-01-14", 480]]),
      firstEntryDate: "2027-01-14",
      remainingMinutes: 480,
      today: "2027-01-14",
    });
    expect(result).toMatchObject({ finishDate: "2027-01-15", workDaysLeft: 1 });
  });

  it("skips holidays", () => {
    const result = projectFinishDate({
      ...base,
      calendar: { ...MON_FRI, holidays: new Set(["2027-01-18"]) },
      remainingMinutes: 960,
      today: "2027-01-15",
    });
    expect(result).toMatchObject({ finishDate: "2027-01-19", workDaysLeft: 2 });
  });

  it("doesn't count today when today is a holiday", () => {
    const result = projectFinishDate({
      ...base,
      calendar: { ...MON_FRI, holidays: new Set(["2027-01-15"]) },
      remainingMinutes: 480,
      today: "2027-01-15",
    });
    expect(result).toMatchObject({ finishDate: "2027-01-18", workDaysLeft: 1 });
  });

  it("finishes on the day a partial final day covers the remainder", () => {
    const result = projectFinishDate({ ...base, remainingMinutes: 481, today: "2027-01-11" });
    expect(result).toMatchObject({ finishDate: "2027-01-12", workDaysLeft: 2 });
  });

  it("uses the history average when there is one", () => {
    const result = projectFinishDate({
      ...base,
      creditedByDate: new Map([["2027-01-11", 240]]),
      firstEntryDate: "2027-01-11",
      remainingMinutes: 720,
      today: "2027-01-12",
    });
    // 240/day: Tue 12, Wed 13, Thu 14
    expect(result).toMatchObject({
      finishDate: "2027-01-14",
      workDaysLeft: 3,
      average: { minutesPerDay: 240, basis: "history" },
    });
  });
});
