import { describe, expect, it } from "vitest";
import { dayKind, splitDaysOff } from "./days-off";

describe("dayKind", () => {
  const calendar = {
    workDays: [1, 2, 3, 4, 5],
    daysOff: new Map([
      ["2027-02-10", "No work / suspended"], // Wednesday
      ["2027-02-13", "Sample Holiday"], // Saturday
    ]),
  };

  it("is a work day on a scheduled weekday", () => {
    expect(dayKind("2027-02-08", calendar)).toEqual({ kind: "work" }); // Monday
  });

  it("is a rest day outside the schedule", () => {
    expect(dayKind("2027-02-14", calendar)).toEqual({ kind: "rest" }); // Sunday
  });

  it("is a day off with its reason, even on a weekend", () => {
    expect(dayKind("2027-02-10", calendar)).toEqual({ kind: "off", reason: "No work / suspended" });
    expect(dayKind("2027-02-13", calendar)).toEqual({ kind: "off", reason: "Sample Holiday" });
  });

  it("follows a custom schedule", () => {
    const sixDays = { ...calendar, workDays: [1, 2, 3, 4, 5, 6] };
    expect(dayKind("2027-02-20", sixDays)).toEqual({ kind: "work" }); // Saturday
  });
});

describe("splitDaysOff", () => {
  const items = [
    { date: "2027-01-01" },
    { date: "2027-03-01" },
    { date: "2027-02-10" },
    { date: "2027-02-01" },
    { date: "2027-02-20" },
  ];

  it("puts today and later in upcoming, soonest first", () => {
    expect(splitDaysOff(items, "2027-02-10").upcoming.map((d) => d.date)).toEqual([
      "2027-02-10",
      "2027-02-20",
      "2027-03-01",
    ]);
  });

  it("puts earlier dates in past, most recent first", () => {
    expect(splitDaysOff(items, "2027-02-10").past.map((d) => d.date)).toEqual(["2027-02-01", "2027-01-01"]);
  });

  it("doesn't change the input array", () => {
    splitDaysOff(items, "2027-02-10");
    expect(items[0].date).toBe("2027-01-01");
  });
});
