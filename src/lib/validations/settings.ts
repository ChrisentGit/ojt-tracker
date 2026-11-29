import { z } from "zod";
import { formatDateOnly } from "@/lib/dates";
import { dateOnly, optionalText } from "./common";

const workDays = z
  .array(z.number().int().min(1).max(7))
  .min(1, "Pick at least one work day")
  .refine((days) => new Set(days).size === days.length, "Work days must be unique")
  .transform((days) => [...days].sort((a, b) => a - b));

const sharedFields = {
  ojtStartDate: dateOnly,
  expectedEndDate: z.union([z.literal(""), dateOnly]).transform((v) => (v === "" ? null : v)),
  requiredHours: z
    .number({ error: "Enter a number" })
    .int("Use whole hours")
    .min(1, "Must be at least 1")
    .max(5000, "That's too many hours"),
  workDays,
  countOvertime: z.boolean(),
  reportDueOffsetDays: z
    .number({ error: "Enter a number" })
    .int("Use whole days")
    .min(0, "Can't be negative")
    .max(30, "At most 30 days"),
  dtrPeriod: z.enum(["MONTHLY", "SEMI_MONTHLY"]),
  studentName: optionalText(200),
  schoolName: optionalText(200),
  course: optionalText(200),
  companyName: optionalText(200),
  department: optionalText(200),
  roleTitle: optionalText(200),
  supervisorName: optionalText(200),
  companyOverview: optionalText(2000),
};

function refineDates<T extends { ojtStartDate: string; expectedEndDate: string | null }>(
  value: T,
  ctx: z.RefinementCtx,
) {
  if (value.expectedEndDate && value.expectedEndDate < value.ojtStartDate) {
    ctx.addIssue({
      code: "custom",
      path: ["expectedEndDate"],
      message: "End date can't be before the start date",
    });
  }
}

/**
 * What the `saveSettings` server action accepts. Durations are integer minutes
 * (PLAN.md §3 rule 3).
 */
export const settingsInputSchema = z
  .object({
    ...sharedFields,
    defaultDailyMinutes: z.number().int().min(30).max(1440),
    maxDailyMinutes: z.number().int().min(30).max(1440),
  })
  .superRefine((value, ctx) => {
    refineDates(value, ctx);
    if (value.maxDailyMinutes < value.defaultDailyMinutes) {
      ctx.addIssue({
        code: "custom",
        path: ["maxDailyMinutes"],
        message: "The daily cap can't be lower than a normal day",
      });
    }
  });

export type SettingsInput = z.input<typeof settingsInputSchema>;
export type SettingsData = z.output<typeof settingsInputSchema>;

const hours = z
  .number({ error: "Enter a number" })
  .min(0.5, "At least 0.5 hours")
  .max(24, "At most 24 hours");

/** The setup wizard form: same fields, but daily durations are entered in hours. */
export const settingsFormSchema = z
  .object({
    ...sharedFields,
    defaultDailyHours: hours,
    maxDailyHours: hours,
  })
  .superRefine((value, ctx) => {
    refineDates(value, ctx);
    if (value.maxDailyHours < value.defaultDailyHours) {
      ctx.addIssue({
        code: "custom",
        path: ["maxDailyHours"],
        message: "The daily cap can't be lower than a normal day",
      });
    }
  });

export type SettingsFormInput = z.input<typeof settingsFormSchema>;
export type SettingsFormData = z.output<typeof settingsFormSchema>;

/** Converts the validated wizard form into the server action's input (hours → minutes). */
export function settingsFormToInput(form: SettingsFormData): SettingsInput {
  const { defaultDailyHours, maxDailyHours, ...rest } = form;
  return {
    ...rest,
    expectedEndDate: rest.expectedEndDate ?? "",
    studentName: rest.studentName ?? "",
    schoolName: rest.schoolName ?? "",
    course: rest.course ?? "",
    companyName: rest.companyName ?? "",
    department: rest.department ?? "",
    roleTitle: rest.roleTitle ?? "",
    supervisorName: rest.supervisorName ?? "",
    companyOverview: rest.companyOverview ?? "",
    defaultDailyMinutes: Math.round(defaultDailyHours * 60),
    maxDailyMinutes: Math.round(maxDailyHours * 60),
  };
}

/** The parts of a saved Settings row the wizard edits (structural, so no Prisma import). */
type SavedSettings = {
  ojtStartDate: Date;
  expectedEndDate: Date | null;
  requiredHours: number;
  workDays: number[];
  defaultDailyMinutes: number;
  maxDailyMinutes: number;
  countOvertime: boolean;
  reportDueOffsetDays: number;
  dtrPeriod: "MONTHLY" | "SEMI_MONTHLY";
  studentName: string | null;
  schoolName: string | null;
  course: string | null;
  companyName: string | null;
  department: string | null;
  roleTitle: string | null;
  supervisorName: string | null;
  companyOverview: string | null;
};

/** Initial wizard values: the saved settings when editing, PLAN.md defaults otherwise. */
export function settingsToFormValues(saved: SavedSettings | null): SettingsFormInput {
  if (!saved) {
    return {
      ojtStartDate: "",
      expectedEndDate: "",
      requiredHours: 486,
      workDays: [1, 2, 3, 4, 5],
      defaultDailyHours: 8,
      maxDailyHours: 8,
      countOvertime: false,
      reportDueOffsetDays: 7,
      dtrPeriod: "MONTHLY",
      studentName: "",
      schoolName: "",
      course: "",
      companyName: "",
      department: "",
      roleTitle: "",
      supervisorName: "",
      companyOverview: "",
    };
  }
  return {
    ojtStartDate: formatDateOnly(saved.ojtStartDate),
    expectedEndDate: saved.expectedEndDate ? formatDateOnly(saved.expectedEndDate) : "",
    requiredHours: saved.requiredHours,
    workDays: saved.workDays,
    defaultDailyHours: saved.defaultDailyMinutes / 60,
    maxDailyHours: saved.maxDailyMinutes / 60,
    countOvertime: saved.countOvertime,
    reportDueOffsetDays: saved.reportDueOffsetDays,
    dtrPeriod: saved.dtrPeriod,
    studentName: saved.studentName ?? "",
    schoolName: saved.schoolName ?? "",
    course: saved.course ?? "",
    companyName: saved.companyName ?? "",
    department: saved.department ?? "",
    roleTitle: saved.roleTitle ?? "",
    supervisorName: saved.supervisorName ?? "",
    companyOverview: saved.companyOverview ?? "",
  };
}
