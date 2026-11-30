import { describe, expect, it } from "vitest";
import { checklistProgress, requirementStatus, sortRequirements } from "./requirements";

describe("requirementStatus", () => {
  const today = "2027-02-10";

  it("is done whenever it's ticked, even if the due date has passed", () => {
    expect(requirementStatus({ done: true, dueDate: "2027-01-01" }, today)).toBe("done");
    expect(requirementStatus({ done: true, dueDate: null }, today)).toBe("done");
  });

  it("has no deadline state without a due date", () => {
    expect(requirementStatus({ done: false, dueDate: null }, today)).toBe("no_date");
  });

  it("is overdue from the day after the due date", () => {
    expect(requirementStatus({ done: false, dueDate: "2027-02-09" }, today)).toBe("overdue");
    expect(requirementStatus({ done: false, dueDate: "2026-12-31" }, today)).toBe("overdue");
  });

  it("is due soon from 7 days before through the due date itself", () => {
    expect(requirementStatus({ done: false, dueDate: "2027-02-10" }, today)).toBe("due_soon");
    expect(requirementStatus({ done: false, dueDate: "2027-02-17" }, today)).toBe("due_soon");
  });

  it("is upcoming when the due date is more than 7 days away", () => {
    expect(requirementStatus({ done: false, dueDate: "2027-02-18" }, today)).toBe("upcoming");
  });
});

describe("sortRequirements", () => {
  const item = (name: string, sortOrder: number, dueDate: string | null, done = false) => ({
    name,
    sortOrder,
    dueDate,
    done,
  });

  it("puts open items by due date, undated after, then done items", () => {
    const sorted = sortRequirements([
      item("done-early", 0, "2027-01-01", true),
      item("undated", 1, null),
      item("due-later", 2, "2027-03-01"),
      item("due-sooner", 3, "2027-02-15"),
    ]);
    expect(sorted.map((r) => r.name)).toEqual(["due-sooner", "due-later", "undated", "done-early"]);
  });

  it("keeps sortOrder for ties: same due date, all undated, or all done", () => {
    const sorted = sortRequirements([
      item("b", 2, null),
      item("a", 1, null),
      item("same-2", 4, "2027-02-15"),
      item("same-1", 3, "2027-02-15"),
      item("done-2", 6, "2027-01-01", true),
      item("done-1", 5, "2027-05-01", true),
    ]);
    expect(sorted.map((r) => r.name)).toEqual(["same-1", "same-2", "a", "b", "done-1", "done-2"]);
  });

  it("doesn't change the input array", () => {
    const input = [item("b", 2, null), item("a", 1, null)];
    sortRequirements(input);
    expect(input.map((r) => r.name)).toEqual(["b", "a"]);
  });
});

describe("checklistProgress", () => {
  it("counts done items and rounds the percent", () => {
    expect(checklistProgress([{ done: true }, { done: false }, { done: false }])).toEqual({
      done: 1,
      total: 3,
      percent: 33,
    });
  });

  it("is 0% for an empty checklist", () => {
    expect(checklistProgress([])).toEqual({ done: 0, total: 0, percent: 0 });
  });
});
