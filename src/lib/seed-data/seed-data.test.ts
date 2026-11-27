import { describe, expect, it } from "vitest";
import { isDateOnlyString } from "@/lib/dates";
import { HOLIDAYS_2027 } from "@/lib/seed-data/holidays";
import { DEFAULT_REQUIREMENTS } from "@/lib/seed-data/requirements";
import { DEFAULT_TEMPLATE_ID, REPORT_TEMPLATES } from "@/lib/seed-data/templates";

describe("2027 holidays (Proclamation No. 1427)", () => {
  it("has 18 non-working days with valid, unique 2027 dates", () => {
    expect(HOLIDAYS_2027).toHaveLength(18);
    const dates = HOLIDAYS_2027.map((h) => h.date);
    expect(new Set(dates).size).toBe(dates.length);
    for (const date of dates) {
      expect(isDateOnlyString(date)).toBe(true);
      expect(date.startsWith("2027-")).toBe(true);
    }
  });

  it("leaves out the EDSA anniversary, which is a special working day", () => {
    expect(HOLIDAYS_2027.map((h) => h.date)).not.toContain("2027-02-25");
  });
});

describe("report templates", () => {
  it("includes the default narrative with the PLAN.md sections", () => {
    const template = REPORT_TEMPLATES.find((t) => t.id === DEFAULT_TEMPLATE_ID);
    expect(template?.sections).toEqual([
      "Introduction",
      "Tasks and Activities",
      "Accomplishments",
      "Learnings",
      "Challenges and Solutions",
      "Plans for Next Week",
    ]);
  });

  it("has unique ids", () => {
    const ids = [...REPORT_TEMPLATES, ...DEFAULT_REQUIREMENTS].map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
