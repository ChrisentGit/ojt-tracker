import { describe, expect, it } from "vitest";
import { dayOffFormSchema, removeDayOffSchema } from "./day-off";

describe("dayOffFormSchema", () => {
  it("accepts a date and trims the reason", () => {
    expect(dayOffFormSchema.parse({ date: "2027-02-10", reason: "  Leave " })).toEqual({
      date: "2027-02-10",
      reason: "Leave",
    });
  });

  it("rejects a bad date, a blank reason and a very long one", () => {
    expect(dayOffFormSchema.safeParse({ date: "2027-02-30", reason: "Leave" }).success).toBe(false);
    expect(dayOffFormSchema.safeParse({ date: "", reason: "Leave" }).success).toBe(false);
    expect(dayOffFormSchema.safeParse({ date: "2027-02-10", reason: "   " }).success).toBe(false);
    expect(dayOffFormSchema.safeParse({ date: "2027-02-10", reason: "x".repeat(81) }).success).toBe(false);
  });
});

describe("removeDayOffSchema", () => {
  it("requires an id", () => {
    expect(removeDayOffSchema.safeParse({ id: "abc" }).success).toBe(true);
    expect(removeDayOffSchema.safeParse({ id: " " }).success).toBe(false);
  });
});
