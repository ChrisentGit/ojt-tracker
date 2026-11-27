import { describe, expect, it } from "vitest";
import { formatInManila, formatMinutes, toManilaDateString } from "@/lib/dates";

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
