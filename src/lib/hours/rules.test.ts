import { describe, expect, it } from "vitest";
import {
  canClockIn,
  entryInterval,
  findOverlap,
  isStaleOpenEntry,
  resolveEntryTimes,
  validateEntryTimes,
  type EntryLike,
} from "./rules";

const at = (iso: string) => new Date(iso);
const NOW = at("2027-01-12T12:00:00Z"); // Jan 12, 8:00 PM Manila

describe("resolveEntryTimes", () => {
  it("converts Manila wall-clock times to UTC", () => {
    const { timeIn, timeOut } = resolveEntryTimes("2027-01-11", "08:00", "17:00");
    expect(timeIn.toISOString()).toBe("2027-01-11T00:00:00.000Z");
    expect(timeOut.toISOString()).toBe("2027-01-11T09:00:00.000Z");
  });

  it("puts a time-out at or before the time-in on the next day", () => {
    const { timeIn, timeOut } = resolveEntryTimes("2027-01-11", "22:00", "06:00");
    expect(timeIn.toISOString()).toBe("2027-01-11T14:00:00.000Z");
    expect(timeOut.toISOString()).toBe("2027-01-11T22:00:00.000Z");
  });
});

describe("validateEntryTimes", () => {
  const base = {
    timeIn: at("2027-01-11T00:00:00Z"),
    timeOut: at("2027-01-11T09:00:00Z"),
    breakMinutes: 60,
  };

  it("accepts a normal day", () => {
    expect(validateEntryTimes(base, NOW)).toBeNull();
  });

  it("rejects a time-out that isn't after the time-in", () => {
    expect(validateEntryTimes({ ...base, timeOut: base.timeIn }, NOW)).toMatch(/after time in/);
  });

  it("rejects spans of 24 hours or more", () => {
    const { timeIn, timeOut } = resolveEntryTimes("2027-01-10", "08:00", "08:00");
    expect(validateEntryTimes({ timeIn, timeOut, breakMinutes: 0 }, NOW)).toMatch(/24 hours/);
  });

  it("rejects a time-out in the future", () => {
    const today = { timeIn: at("2027-01-12T09:00:00Z"), timeOut: at("2027-01-12T12:01:00Z") };
    expect(validateEntryTimes({ ...today, breakMinutes: 0 }, NOW)).toMatch(/future/);
  });

  it("allows a break longer than the span (rule 4 clamps it)", () => {
    expect(validateEntryTimes({ ...base, breakMinutes: 600 }, NOW)).toBeNull();
  });
});

describe("findOverlap (rule 7)", () => {
  const morning: EntryLike = {
    id: "morning",
    date: "2027-01-11",
    ...resolveEntryTimes("2027-01-11", "08:00", "12:00"),
  };
  const afternoon: EntryLike = {
    id: "afternoon",
    date: "2027-01-11",
    ...resolveEntryTimes("2027-01-11", "13:00", "17:00"),
  };
  const candidate = (timeIn: string, timeOut: string, date = "2027-01-11") => ({
    date,
    ...resolveEntryTimes(date, timeIn, timeOut),
  });

  it("rejects an entry inside another one", () => {
    expect(findOverlap(candidate("09:00", "10:00"), [morning, afternoon])).toBe(morning);
  });

  it("rejects an entry that partly overlaps", () => {
    expect(findOverlap(candidate("11:30", "13:30"), [morning, afternoon])).toBe(morning);
  });

  it("rejects an entry that covers another one", () => {
    expect(findOverlap(candidate("12:30", "18:00"), [morning, afternoon])).toBe(afternoon);
  });

  it("allows back-to-back entries", () => {
    expect(findOverlap(candidate("12:00", "13:00"), [morning, afternoon])).toBeNull();
  });

  it("ignores the entry being edited", () => {
    expect(
      findOverlap({ ...candidate("08:30", "12:30"), id: "morning" }, [morning, afternoon]),
    ).toBeNull();
  });

  it("treats an entry without a time-out as running to the end of its Manila day", () => {
    const open: EntryLike = {
      id: "open",
      date: "2027-01-11",
      timeIn: at("2027-01-11T05:00:00Z"), // 1:00 PM Manila
      timeOut: null,
    };
    expect(entryInterval(open).end.toISOString()).toBe("2027-01-11T16:00:00.000Z"); // midnight Manila
    expect(findOverlap(candidate("20:00", "21:00"), [open])).toBe(open);
    expect(findOverlap(candidate("08:00", "12:00"), [open])).toBeNull();
  });

  it("catches an overnight entry overlapping the next morning", () => {
    const overnight = candidate("22:00", "09:00"); // ends Jan 12, 09:00 Manila
    const nextMorning: EntryLike = {
      id: "next",
      date: "2027-01-12",
      ...resolveEntryTimes("2027-01-12", "08:00", "12:00"),
    };
    expect(findOverlap(overnight, [nextMorning])).toBe(nextMorning);
  });
});

describe("isStaleOpenEntry (rule 6)", () => {
  it("flags an OPEN entry from an earlier Manila day", () => {
    expect(isStaleOpenEntry({ status: "OPEN", date: "2027-01-11" }, "2027-01-12")).toBe(true);
  });

  it("leaves today's OPEN entry alone", () => {
    expect(isStaleOpenEntry({ status: "OPEN", date: "2027-01-12" }, "2027-01-12")).toBe(false);
  });

  it("ignores entries that aren't OPEN", () => {
    expect(isStaleOpenEntry({ status: "CLOSED", date: "2027-01-01" }, "2027-01-12")).toBe(false);
    expect(isStaleOpenEntry({ status: "NEEDS_FIX", date: "2027-01-01" }, "2027-01-12")).toBe(false);
  });
});

describe("canClockIn (rule 5)", () => {
  it("blocks while an entry is OPEN", () => {
    expect(canClockIn([{ status: "CLOSED" }, { status: "OPEN" }])).toBe(false);
  });

  it("allows clocking in when nothing is OPEN, even with NEEDS_FIX entries", () => {
    expect(canClockIn([{ status: "CLOSED" }, { status: "NEEDS_FIX" }])).toBe(true);
    expect(canClockIn([])).toBe(true);
  });
});
