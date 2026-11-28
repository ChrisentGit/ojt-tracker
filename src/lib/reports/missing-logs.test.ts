import { describe, expect, it } from "vitest";
import { findMissingLogDates } from "./missing-logs";

const TODAY = "2027-01-14";

describe("findMissingLogDates (rule 11)", () => {
  it("lists days with time entries but no log, newest first", () => {
    const missing = findMissingLogDates({
      entries: [
        { date: "2027-01-11", status: "CLOSED" },
        { date: "2027-01-12", status: "CLOSED" },
        { date: "2027-01-12", status: "CLOSED" }, // two entries, one day
        { date: "2027-01-13", status: "CLOSED" },
      ],
      logDates: ["2027-01-13"],
      today: TODAY,
    });
    expect(missing).toEqual(["2027-01-12", "2027-01-11"]);
  });

  it("counts NEEDS_FIX days as missing too", () => {
    const missing = findMissingLogDates({
      entries: [{ date: "2027-01-13", status: "NEEDS_FIX" }],
      logDates: [],
      today: TODAY,
    });
    expect(missing).toEqual(["2027-01-13"]);
  });

  it("doesn't list today while I'm still clocked in", () => {
    const missing = findMissingLogDates({
      entries: [
        { date: TODAY, status: "CLOSED" },
        { date: TODAY, status: "OPEN" },
      ],
      logDates: [],
      today: TODAY,
    });
    expect(missing).toEqual([]);
  });

  it("lists today once I've clocked out", () => {
    const missing = findMissingLogDates({
      entries: [{ date: TODAY, status: "CLOSED" }],
      logDates: [],
      today: TODAY,
    });
    expect(missing).toEqual([TODAY]);
  });

  it("ignores days without entries and future dates", () => {
    const missing = findMissingLogDates({
      entries: [{ date: "2027-01-20", status: "CLOSED" }],
      logDates: ["2027-01-10"], // a log on a day with no entries is fine
      today: TODAY,
    });
    expect(missing).toEqual([]);
  });
});
