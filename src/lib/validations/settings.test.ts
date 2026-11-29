import { describe, expect, it } from "vitest";
import {
  settingsFormSchema,
  settingsFormToInput,
  settingsInputSchema,
  settingsToFormValues,
  type SettingsFormInput,
  type SettingsInput,
} from "@/lib/validations/settings";

const validInput: SettingsInput = {
  ojtStartDate: "2027-01-11",
  expectedEndDate: "",
  requiredHours: 486,
  workDays: [5, 1, 2, 3, 4],
  defaultDailyMinutes: 480,
  maxDailyMinutes: 480,
  countOvertime: false,
  reportDueOffsetDays: 7,
  dtrPeriod: "MONTHLY",
  studentName: "",
  schoolName: "",
  course: "",
  companyName: "  Acme Corp  ",
  department: "",
  roleTitle: "",
  supervisorName: "",
  companyOverview: "",
};

function issuePaths(input: unknown) {
  const result = settingsInputSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((i) => i.path.join("."));
}

describe("settingsInputSchema", () => {
  it("accepts valid input and normalizes it", () => {
    const data = settingsInputSchema.parse(validInput);
    expect(data.expectedEndDate).toBeNull();
    expect(data.companyName).toBe("Acme Corp");
    expect(data.department).toBeNull();
    expect(data.workDays).toEqual([1, 2, 3, 4, 5]);
  });

  it("rejects an end date before the start date", () => {
    expect(issuePaths({ ...validInput, expectedEndDate: "2027-01-10" })).toContain(
      "expectedEndDate",
    );
  });

  it("accepts an end date on or after the start date", () => {
    expect(issuePaths({ ...validInput, expectedEndDate: "2027-05-31" })).toEqual([]);
  });

  it("rejects impossible dates", () => {
    expect(issuePaths({ ...validInput, ojtStartDate: "2027-02-30" })).toContain("ojtStartDate");
    expect(issuePaths({ ...validInput, ojtStartDate: "" })).toContain("ojtStartDate");
  });

  it("rejects a daily cap lower than a normal day", () => {
    expect(issuePaths({ ...validInput, maxDailyMinutes: 420 })).toContain("maxDailyMinutes");
  });

  it("requires at least one unique work day", () => {
    expect(issuePaths({ ...validInput, workDays: [] })).toContain("workDays");
    expect(issuePaths({ ...validInput, workDays: [1, 1] })).toContain("workDays");
    expect(issuePaths({ ...validInput, workDays: [8] })).toContain("workDays.0");
  });

  it("requires whole required hours", () => {
    expect(issuePaths({ ...validInput, requiredHours: 486.5 })).toContain("requiredHours");
    expect(issuePaths({ ...validInput, requiredHours: Number.NaN })).toContain("requiredHours");
  });

  it("rejects non-integer minutes", () => {
    expect(issuePaths({ ...validInput, defaultDailyMinutes: 450.5 })).toContain(
      "defaultDailyMinutes",
    );
  });
});

describe("wizard form ↔ action input", () => {
  const formValues: SettingsFormInput = {
    ...settingsToFormValues(null),
    ojtStartDate: "2027-01-11",
    defaultDailyHours: 7.5,
    maxDailyHours: 9,
  };

  it("converts hours to integer minutes", () => {
    const input = settingsFormToInput(settingsFormSchema.parse(formValues));
    expect(input.defaultDailyMinutes).toBe(450);
    expect(input.maxDailyMinutes).toBe(540);
    expect(settingsInputSchema.safeParse(input).success).toBe(true);
  });

  it("defaults to 486 hours, Mon–Fri, 8h days, due the following Monday, monthly DTR", () => {
    const defaults = settingsToFormValues(null);
    expect(defaults).toMatchObject({
      requiredHours: 486,
      workDays: [1, 2, 3, 4, 5],
      defaultDailyHours: 8,
      maxDailyHours: 8,
      countOvertime: false,
      reportDueOffsetDays: 7,
      dtrPeriod: "MONTHLY",
    });
  });

  it("round-trips saved settings back into the form", () => {
    const values = settingsToFormValues({
      ojtStartDate: new Date("2027-01-11T00:00:00Z"),
      expectedEndDate: null,
      requiredHours: 600,
      workDays: [1, 2, 3, 4, 5, 6],
      defaultDailyMinutes: 450,
      maxDailyMinutes: 480,
      countOvertime: true,
      reportDueOffsetDays: 5,
      dtrPeriod: "SEMI_MONTHLY",
      studentName: "Juan Dela Cruz",
      schoolName: null,
      course: "BSIT",
      companyName: "Acme",
      department: null,
      roleTitle: null,
      supervisorName: null,
      companyOverview: null,
    });
    expect(values).toMatchObject({
      ojtStartDate: "2027-01-11",
      expectedEndDate: "",
      defaultDailyHours: 7.5,
      studentName: "Juan Dela Cruz",
      schoolName: "",
      course: "BSIT",
      companyName: "Acme",
      department: "",
    });
  });

  it("flags the daily cap in hours on the form", () => {
    const result = settingsFormSchema.safeParse({ ...formValues, maxDailyHours: 7 });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((i) => i.path.join("."))).toContain("maxDailyHours");
  });
});
