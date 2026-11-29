import { describe, expect, it } from "vitest";
import { setDtrPeriodMarkSchema } from "./dtr";

describe("setDtrPeriodMarkSchema", () => {
  const valid = { start: "2027-02-01", end: "2027-02-28", mark: "signed", done: true };

  it("accepts a valid mark", () => {
    expect(setDtrPeriodMarkSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects bad dates, reversed ranges, unknown marks and non-boolean done", () => {
    expect(setDtrPeriodMarkSchema.safeParse({ ...valid, start: "2027-02-30" }).success).toBe(false);
    expect(setDtrPeriodMarkSchema.safeParse({ ...valid, start: "2027-03-01" }).success).toBe(false);
    expect(setDtrPeriodMarkSchema.safeParse({ ...valid, mark: "approved" }).success).toBe(false);
    expect(setDtrPeriodMarkSchema.safeParse({ ...valid, done: "yes" }).success).toBe(false);
  });
});
