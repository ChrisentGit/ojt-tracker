import { describe, expect, it } from "vitest";
import {
  formatDateOnly,
  formatInManila,
  formatMinutes,
  isDateOnlyString,
  parseDateOnly,
  toManilaDateString,
} from "@/lib/dates";

describe("date-only values (@db.Date columns)", () => {
  it("validates real calendar dates", () => {
    expect(isDateOnlyString("2027-01-11")).toBe(true);
    expect(isDateOnlyString("2028-02-29")).toBe(true); // leap year
    expect(isDateOnlyString("2027-02-29")).toBe(false);
    expect(isDateOnlyString("2027-13-01")).toBe(false);
    expect(isDateOnlyString("2027-1-11")).toBe(false);
    expect(isDateOnlyString("")).toBe(false);
  });

  it("parses to midnight UTC and formats back unchanged", () => {
    const date = parseDateOnly("2027-01-11");
    expect(date.toISOString()).toBe("2027-01-11T00:00:00.000Z");
    expect(formatDateOnly(date)).toBe("2027-01-11");
  });

  it("throws on invalid input", () => {
    expect(() => parseDateOnly("2027-02-30")).toThrow(RangeError);
  });
});

describe("formatMinutes", () => {
  it("formats whole and partial hours", () => {
    expect(formatMinutes(0)).toBe("0h 0m");
    expect(formatMinutes(45)).toBe("0h 45m");
    expect(formatMinutes(480)).toBe("8h 0m");
    expect(formatMinutes(125)).toBe("2h 5m");
  });

  it("keeps the sign for negative durations", () => {
    expect(formatMinutes(-90)).toBe("-1h 30m");
  });

  it("rejects non-integer minutes", () => {
    expect(() => formatMinutes(1.5)).toThrow(RangeError);
  });
});

describe("Manila dates", () => {
  it("uses the Manila calendar date, not the UTC one", () => {
    // 17:00 UTC on Nov 27 is 01:00 on Nov 28 in Manila (UTC+8).
    expect(toManilaDateString(new Date("2026-11-27T17:00:00Z"))).toBe("2026-11-28");
    expect(toManilaDateString(new Date("2026-11-27T15:59:00Z"))).toBe("2026-11-27");
  });

  it("formats times in Manila", () => {
    expect(formatInManila(new Date("2026-11-27T00:30:00Z"), "h:mm a")).toBe("8:30 AM");
  });
});
