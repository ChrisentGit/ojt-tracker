import { describe, expect, it } from "vitest";
import { type AttentionInput, buildAttentionItems } from "./attention";

// Today is Wed Feb 17, 2027. Reports are due the following Monday (offset 7).
const TODAY = "2027-02-17";
const EMPTY: AttentionInput = {
  today: TODAY,
  needsFixDates: [],
  reportWeeks: [],
  missingLogDates: [],
  unsignedPeriods: [],
};

const week = (weekNumber: number, weekStart: string, weekEnd: string, dueDate: string) => ({
  weekNumber,
  weekStart,
  weekEnd,
  dueDate,
  status: "NOT_STARTED" as const,
});

describe("buildAttentionItems", () => {
  it("is empty when everything is caught up", () => {
    expect(buildAttentionItems(EMPTY)).toEqual([]);
  });

  it("lists overdue and due-soon reports, skipping submitted and upcoming ones", () => {
    const items = buildAttentionItems({
      ...EMPTY,
      reportWeeks: [
        { ...week(1, "2027-02-01", "2027-02-07", "2027-02-08"), status: "SUBMITTED" },
        { ...week(2, "2027-02-08", "2027-02-14", "2027-02-15"), status: "FINAL" },
        week(3, "2027-02-15", "2027-02-21", "2027-02-22"),
      ],
    });
    expect(items).toEqual([
      expect.objectContaining({
        kind: "REPORT_OVERDUE",
        title: "Week 2 report is overdue",
        detail: "Was due Mon, Feb 15 · Final",
        href: "/reports/2027-02-08",
      }),
    ]);

    // Two days later week 3 (due Mon Feb 22) is still 3 days out; on Sat it's due soon.
    const saturday = buildAttentionItems({
      ...EMPTY,
      today: "2027-02-20",
      reportWeeks: [week(3, "2027-02-15", "2027-02-21", "2027-02-22")],
    });
    expect(saturday).toEqual([
      expect.objectContaining({
        kind: "REPORT_DUE_SOON",
        title: "Week 3 report is due Monday",
        detail: "Feb 15–21, 2027 · Not started",
      }),
    ]);
  });

  it("says today/tomorrow for reports due very soon", () => {
    const titles = (today: string) =>
      buildAttentionItems({
        ...EMPTY,
        today,
        reportWeeks: [week(3, "2027-02-15", "2027-02-21", "2027-02-22")],
      }).map((i) => i.title);
    expect(titles("2027-02-21")).toEqual(["Week 3 report is due tomorrow"]);
    expect(titles("2027-02-22")).toEqual(["Week 3 report is due today"]);
  });

  it("links each missing log to its date and shows today's as 'Log today'", () => {
    const items = buildAttentionItems({
      ...EMPTY,
      missingLogDates: [TODAY, "2027-02-15", "2027-02-12"],
    });
    expect(items.map((i) => [i.title, i.href])).toEqual([
      ["Write the log for Fri, Feb 12", "/logs?date=2027-02-12"],
      ["Write the log for Mon, Feb 15", "/logs?date=2027-02-15"],
      ["Log today", `/logs?date=${TODAY}`],
    ]);
  });

  it("groups many missing past logs into one item", () => {
    const items = buildAttentionItems({
      ...EMPTY,
      missingLogDates: [TODAY, "2027-02-16", "2027-02-15", "2027-02-12", "2027-02-11"],
    });
    expect(items.map((i) => [i.title, i.detail, i.href])).toEqual([
      ["4 days have no daily log", "Oldest: Thu, Feb 11", "/logs"],
      ["Log today", "You have hours today but no daily log yet.", `/logs?date=${TODAY}`],
    ]);
  });

  it("lists each NEEDS_FIX date once, linking to its week", () => {
    const items = buildAttentionItems({ ...EMPTY, needsFixDates: ["2027-02-16", "2027-02-16"] });
    expect(items).toEqual([
      expect.objectContaining({
        kind: "NEEDS_FIX",
        title: "Set the time-out for Tue, Feb 16",
        href: "/time?week=2027-02-15",
        tone: "urgent",
      }),
    ]);
  });

  it("lists unsigned DTR periods and says whether they're printed", () => {
    const items = buildAttentionItems({
      ...EMPTY,
      unsignedPeriods: [
        { start: "2027-01-16", end: "2027-01-31", printedAt: new Date("2027-02-01T01:00:00Z") },
        { start: "2027-01-01", end: "2027-01-15", printedAt: null },
      ],
    });
    expect(items.map((i) => [i.title, i.detail])).toEqual([
      ["Get the Jan 1–15, 2027 DTR signed", "Not printed yet."],
      ["Get the Jan 16–31, 2027 DTR signed", "Printed, waiting for your supervisor's signature."],
    ]);
  });

  it("orders groups by urgency", () => {
    const items = buildAttentionItems({
      today: TODAY,
      needsFixDates: ["2027-02-16"],
      reportWeeks: [
        week(2, "2027-02-08", "2027-02-14", "2027-02-15"),
        week(3, "2027-02-15", "2027-02-21", "2027-02-19"),
      ],
      missingLogDates: ["2027-02-12"],
      unsignedPeriods: [{ start: "2027-01-01", end: "2027-01-31", printedAt: null }],
    });
    expect(items.map((i) => i.kind)).toEqual([
      "NEEDS_FIX",
      "REPORT_OVERDUE",
      "REPORT_DUE_SOON",
      "MISSING_LOG",
      "DTR_UNSIGNED",
    ]);
  });
});
