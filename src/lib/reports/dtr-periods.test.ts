import { describe, expect, it } from "vitest";
import {
  applyDtrMark,
  dtrPeriodContaining,
  formatDtrPeriod,
  listDtrPeriods,
  summarizeDtrPeriods,
} from "./dtr-periods";

describe("applyDtrMark", () => {
  const earlier = new Date("2027-02-01T01:00:00Z");
  const now = new Date("2027-02-03T01:00:00Z");
  const none = { printedAt: null, signedAt: null };

  it("marks printed, keeping the first time it was marked", () => {
    expect(applyDtrMark(none, { mark: "printed", done: true, now })).toEqual({ printedAt: now, signedAt: null });
    expect(applyDtrMark({ printedAt: earlier, signedAt: null }, { mark: "printed", done: true, now })).toEqual({
      printedAt: earlier,
      signedAt: null,
    });
  });

  it("signing also marks it printed", () => {
    expect(applyDtrMark(none, { mark: "signed", done: true, now })).toEqual({ printedAt: now, signedAt: now });
    expect(applyDtrMark({ printedAt: earlier, signedAt: null }, { mark: "signed", done: true, now })).toEqual({
      printedAt: earlier,
      signedAt: now,
    });
  });

  it("un-signing keeps it printed; un-printing clears both", () => {
    const both = { printedAt: earlier, signedAt: earlier };
    expect(applyDtrMark(both, { mark: "signed", done: false, now })).toEqual({ printedAt: earlier, signedAt: null });
    expect(applyDtrMark(both, { mark: "printed", done: false, now })).toEqual(none);
  });
});

describe("formatDtrPeriod", () => {
  it("names whole months and shows half-months as ranges", () => {
    expect(formatDtrPeriod({ start: "2027-02-01", end: "2027-02-28" })).toBe("February 2027");
    expect(formatDtrPeriod({ start: "2027-02-01", end: "2027-02-15" })).toBe("Feb 1–15, 2027");
    expect(formatDtrPeriod({ start: "2027-02-16", end: "2027-02-28" })).toBe("Feb 16–28, 2027");
  });
});

describe("dtrPeriodContaining (rule 20)", () => {
  it("uses the calendar month for MONTHLY, including leap-year February", () => {
    expect(dtrPeriodContaining("2027-02-10", "MONTHLY")).toEqual({ start: "2027-02-01", end: "2027-02-28" });
    expect(dtrPeriodContaining("2028-02-29", "MONTHLY")).toEqual({ start: "2028-02-01", end: "2028-02-29" });
    expect(dtrPeriodContaining("2027-04-30", "MONTHLY")).toEqual({ start: "2027-04-01", end: "2027-04-30" });
  });

  it("splits SEMI_MONTHLY into the 1st–15th and the 16th–end", () => {
    expect(dtrPeriodContaining("2027-03-15", "SEMI_MONTHLY")).toEqual({ start: "2027-03-01", end: "2027-03-15" });
    expect(dtrPeriodContaining("2027-03-16", "SEMI_MONTHLY")).toEqual({ start: "2027-03-16", end: "2027-03-31" });
    expect(dtrPeriodContaining("2027-06-20", "SEMI_MONTHLY")).toEqual({ start: "2027-06-16", end: "2027-06-30" });
    expect(dtrPeriodContaining("2027-02-28", "SEMI_MONTHLY")).toEqual({ start: "2027-02-16", end: "2027-02-28" });
  });
});

describe("listDtrPeriods", () => {
  it("lists full periods from the start date's period through today's, across a year boundary", () => {
    expect(
      listDtrPeriods({ ojtStartDate: "2026-11-18", today: "2027-01-05", type: "MONTHLY" }),
    ).toEqual([
      { start: "2026-11-01", end: "2026-11-30" },
      { start: "2026-12-01", end: "2026-12-31" },
      { start: "2027-01-01", end: "2027-01-31" },
    ]);
  });

  it("lists semi-monthly halves", () => {
    expect(
      listDtrPeriods({ ojtStartDate: "2027-01-20", today: "2027-02-16", type: "SEMI_MONTHLY" }),
    ).toEqual([
      { start: "2027-01-16", end: "2027-01-31" },
      { start: "2027-02-01", end: "2027-02-15" },
      { start: "2027-02-16", end: "2027-02-28" },
    ]);
  });

  it("is empty before OJT starts and stops at the end date's period once OJT is over", () => {
    expect(listDtrPeriods({ ojtStartDate: "2027-01-20", today: "2027-01-01", type: "MONTHLY" })).toEqual([]);
    expect(
      listDtrPeriods({
        ojtStartDate: "2027-01-20",
        expectedEndDate: "2027-02-10",
        today: "2027-06-01",
        type: "MONTHLY",
      }).map((p) => p.start),
    ).toEqual(["2027-01-01", "2027-02-01"]);
  });
});

describe("summarizeDtrPeriods", () => {
  const periods = [
    { start: "2027-01-01", end: "2027-01-31" },
    { start: "2027-02-01", end: "2027-02-28" },
    { start: "2027-03-01", end: "2027-03-31" },
  ];
  const credit = { maxDailyMinutes: 480, countOvertime: false };
  const entries = [
    { date: "2027-01-28", status: "CLOSED", minutes: 600 }, // capped to 480
    { date: "2027-01-29", status: "CLOSED", minutes: 240 },
    { date: "2027-02-01", status: "NEEDS_FIX", minutes: null },
    { date: "2027-03-01", status: "CLOSED", minutes: 480 },
  ];
  const signed = new Date("2027-02-03T02:00:00Z");

  it("adds credited minutes, worked days and marks to each period", () => {
    const [jan, feb, mar] = summarizeDtrPeriods({
      periods,
      marks: [{ start: "2027-01-01", end: "2027-01-31", printedAt: signed, signedAt: signed }],
      entries,
      credit,
      today: "2027-03-02",
    });
    expect(jan).toMatchObject({ creditedMinutes: 720, workedDays: 2, signedAt: signed, isPast: true });
    expect(feb).toMatchObject({ creditedMinutes: 0, workedDays: 1, printedAt: null, signedAt: null });
    expect(mar).toMatchObject({ creditedMinutes: 480, isPast: false });
  });

  it("flags only past, worked, unsigned periods as needing a signature", () => {
    const flags = summarizeDtrPeriods({
      periods,
      marks: [{ start: "2027-01-01", end: "2027-01-31", printedAt: signed, signedAt: signed }],
      entries,
      credit,
      today: "2027-03-02",
    }).map((p) => p.needsSignature);
    // Jan signed; Feb past + worked (a NEEDS_FIX day still counts as worked); Mar not over yet.
    expect(flags).toEqual([false, true, false]);
  });

  it("doesn't flag a past period with no entries", () => {
    const [jan] = summarizeDtrPeriods({ periods, marks: [], entries: [], credit, today: "2027-03-02" });
    expect(jan.needsSignature).toBe(false);
  });

  it("ignores marks for a range that isn't a current period", () => {
    const [jan] = summarizeDtrPeriods({
      periods,
      marks: [{ start: "2027-01-01", end: "2027-01-15", printedAt: signed, signedAt: signed }],
      entries,
      credit,
      today: "2027-03-02",
    });
    expect(jan.signedAt).toBeNull();
    expect(jan.needsSignature).toBe(true);
  });
});
