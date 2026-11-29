import { describe, expect, it } from "vitest";
import { reportDeadline, reportDueDate } from "./status";

describe("reportDueDate (rule 13)", () => {
  it("adds the offset to the week's Monday", () => {
    expect(reportDueDate("2027-02-08", 7)).toBe("2027-02-15");
    expect(reportDueDate("2027-02-08", 5)).toBe("2027-02-13");
    expect(reportDueDate("2026-12-28", 7)).toBe("2027-01-04");
  });
});

describe("reportDeadline (rule 15)", () => {
  const due = "2027-02-15";

  it("is overdue once today is past the due date and it isn't submitted", () => {
    expect(reportDeadline({ status: "NOT_STARTED", dueDate: due, today: "2027-02-16" })).toBe("overdue");
    expect(reportDeadline({ status: "DRAFT", dueDate: due, today: "2027-03-01" })).toBe("overdue");
    expect(reportDeadline({ status: "FINAL", dueDate: due, today: "2027-02-16" })).toBe("overdue");
  });

  it("is due soon from 2 days before through the due date itself", () => {
    expect(reportDeadline({ status: "DRAFT", dueDate: due, today: "2027-02-13" })).toBe("due_soon");
    expect(reportDeadline({ status: "DRAFT", dueDate: due, today: "2027-02-14" })).toBe("due_soon");
    expect(reportDeadline({ status: "DRAFT", dueDate: due, today: "2027-02-15" })).toBe("due_soon");
  });

  it("is upcoming when the due date is more than 2 days away", () => {
    expect(reportDeadline({ status: "NOT_STARTED", dueDate: due, today: "2027-02-12" })).toBe("upcoming");
  });

  it("is never overdue or due soon once submitted", () => {
    expect(reportDeadline({ status: "SUBMITTED", dueDate: due, today: "2027-03-01" })).toBe("submitted");
    expect(reportDeadline({ status: "SUBMITTED", dueDate: due, today: "2027-02-14" })).toBe("submitted");
  });
});
