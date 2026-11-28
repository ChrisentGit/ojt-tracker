import { describe, expect, it } from "vitest";
import { computeEntryMinutes, minutesBetween } from "./compute";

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
