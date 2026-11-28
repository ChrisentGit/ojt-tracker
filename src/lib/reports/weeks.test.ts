import { describe, expect, it } from "vitest";
import { findOjtWeek, formatWeekRange, listOjtWeeks } from "./weeks";

// OJT starts Wed Jan 13, 2027 → week 1 is Mon Jan 11 – Sun Jan 17.
const RANGE = { ojtStartDate: "2027-01-13", today: "2027-01-27" };

describe("listOjtWeeks (rule 12)", () => {
  it("starts week 1 on the Monday of the start date's week and stops at the current week", () => {
    expect(listOjtWeeks(RANGE)).toEqual([
      { weekNumber: 1, weekStart: "2027-01-11", weekEnd: "2027-01-17" },
      { weekNumber: 2, weekStart: "2027-01-18", weekEnd: "2027-01-24" },
      { weekNumber: 3, weekStart: "2027-01-25", weekEnd: "2027-01-31" },
    ]);
  });

  it("is empty before OJT starts", () => {
    expect(listOjtWeeks({ ...RANGE, today: "2027-01-01" })).toEqual([]);
  });

  it("stops at the expected end date's week once OJT is over", () => {
    const weeks = listOjtWeeks({ ...RANGE, expectedEndDate: "2027-01-19", today: "2027-03-01" });
    expect(weeks.map((w) => w.weekNumber)).toEqual([1, 2]);
  });
});

describe("findOjtWeek", () => {
  it("finds a listed week by its Monday", () => {
    expect(findOjtWeek("2027-01-18", RANGE)).toMatchObject({ weekNumber: 2 });
  });

  it("rejects non-Mondays, weeks before OJT, future weeks and junk", () => {
    expect(findOjtWeek("2027-01-19", RANGE)).toBeNull();
    expect(findOjtWeek("2027-01-04", RANGE)).toBeNull();
    expect(findOjtWeek("2027-02-01", RANGE)).toBeNull();
    expect(findOjtWeek("nope", RANGE)).toBeNull();
  });
});

describe("formatWeekRange", () => {
  it("handles same month, cross-month and cross-year weeks", () => {
    expect(formatWeekRange("2027-02-08", "2027-02-14")).toBe("Feb 8–14, 2027");
    expect(formatWeekRange("2027-03-29", "2027-04-04")).toBe("Mar 29 – Apr 4, 2027");
    expect(formatWeekRange("2026-12-28", "2027-01-03")).toBe("Dec 28, 2026 – Jan 3, 2027");
  });
});
