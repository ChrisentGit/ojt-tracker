import { describe, expect, it } from "vitest";
import {
  computeEntryMinutes,
  creditDay,
  dailyTotals,
  minutesBetween,
  progress,
  sumCredited,
  type CreditableEntry,
} from "./compute";
import { resolveEntryTimes } from "./rules";

const at = (iso: string) => new Date(iso);

describe("computeEntryMinutes (rule 4)", () => {
  it("subtracts the break from the span", () => {
    // 08:00–17:00 Manila with a 1h lunch → 8h
    expect(computeEntryMinutes(at("2027-01-11T00:00:00Z"), at("2027-01-11T09:00:00Z"), 60)).toBe(480);
  });

  it("works without a break", () => {
    expect(computeEntryMinutes(at("2027-01-11T00:00:00Z"), at("2027-01-11T02:30:00Z"), 0)).toBe(150);
  });

  it("clamps at 0 when the break is longer than the span", () => {
    expect(computeEntryMinutes(at("2027-01-11T00:00:00Z"), at("2027-01-11T00:30:00Z"), 60)).toBe(0);
  });

  it("drops partial minutes so the result is always an integer", () => {
    expect(computeEntryMinutes(at("2027-01-11T00:00:00Z"), at("2027-01-11T01:00:59.900Z"), 0)).toBe(60);
    expect(minutesBetween(at("2027-01-11T00:00:30Z"), at("2027-01-11T00:01:29Z"))).toBe(0);
  });

  it("handles an entry that crosses midnight", () => {
    // 22:00 → 06:00 Manila the next day, 30 min break
    expect(computeEntryMinutes(at("2027-01-11T14:00:00Z"), at("2027-01-11T22:00:00Z"), 30)).toBe(450);
  });
});

const CAP_8H = { maxDailyMinutes: 480, countOvertime: false };
const closed = (date: string, minutes: number): CreditableEntry => ({ date, status: "CLOSED", minutes });

describe("creditDay (rule 8)", () => {
  it("caps a day at maxDailyMinutes when overtime doesn't count", () => {
    expect(creditDay(600, CAP_8H)).toBe(480);
    expect(creditDay(300, CAP_8H)).toBe(300);
  });

  it("credits everything when overtime counts", () => {
    expect(creditDay(600, { ...CAP_8H, countOvertime: true })).toBe(600);
  });
});

describe("dailyTotals", () => {
  it("adds up a day's entries before applying the cap", () => {
    const totals = dailyTotals([closed("2027-01-11", 240), closed("2027-01-11", 270)], CAP_8H);
    expect(totals.get("2027-01-11")).toEqual({
      date: "2027-01-11",
      rawMinutes: 510,
      creditedMinutes: 480,
      overtimeMinutes: 30,
    });
  });

  it("keeps overtime when countOvertime is on", () => {
    const totals = dailyTotals([closed("2027-01-11", 600)], { ...CAP_8H, countOvertime: true });
    expect(totals.get("2027-01-11")).toMatchObject({ creditedMinutes: 600, overtimeMinutes: 0 });
  });

  it("only counts CLOSED entries (rule 9)", () => {
    const totals = dailyTotals(
      [
        closed("2027-01-11", 120),
        { date: "2027-01-11", status: "OPEN", minutes: null },
        { date: "2027-01-12", status: "NEEDS_FIX", minutes: null },
      ],
      CAP_8H,
    );
    expect(totals.get("2027-01-11")?.creditedMinutes).toBe(120);
    expect(totals.has("2027-01-12")).toBe(false);
  });

  it("counts an overnight entry fully toward the day it started", () => {
    const { timeIn, timeOut } = resolveEntryTimes("2027-01-11", "22:00", "06:00");
    const minutes = computeEntryMinutes(timeIn, timeOut, 30); // 7h 30m
    const totals = dailyTotals([closed("2027-01-11", minutes)], CAP_8H);
    expect(totals.get("2027-01-11")?.creditedMinutes).toBe(450);
    expect(totals.has("2027-01-12")).toBe(false);
  });
});

describe("sumCredited", () => {
  const days = [...dailyTotals([closed("2027-01-10", 300), closed("2027-01-11", 600), closed("2027-01-18", 60)], CAP_8H).values()];

  it("sums all credited minutes", () => {
    expect(sumCredited(days)).toBe(300 + 480 + 60);
  });

  it("limits to an inclusive date range", () => {
    expect(sumCredited(days, { from: "2027-01-11", to: "2027-01-17" })).toBe(480);
  });
});

describe("progress", () => {
  it("computes remaining and percent with one decimal", () => {
    expect(progress(6450, 486)).toEqual({
      requiredMinutes: 29160,
      renderedMinutes: 6450,
      remainingMinutes: 22710,
      percent: 22.1,
    });
  });

  it("never goes past 100% or below 0 remaining", () => {
    expect(progress(30000, 486)).toMatchObject({ remainingMinutes: 0, percent: 100 });
  });
});
