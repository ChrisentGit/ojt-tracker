import { z } from "zod";
import { dateOnly, optionalText } from "./common";

export const TONES = ["semi-formal", "formal"] as const;
export const LENGTHS = ["short", "standard", "detailed"] as const;
export const LANGUAGES = ["english", "filipino", "taglish"] as const;

/** Per-report options (PLAN.md §4 Inputs). Stored with each pasted version. */
export const reportOptionsSchema = z.object({
  templateId: z.string().trim().min(1, "Pick a template"),
  tone: z.enum(TONES),
  length: z.enum(LENGTHS),
  language: z.enum(LANGUAGES),
  notes: optionalText(2000),
});

export type ReportOptionsInput = z.input<typeof reportOptionsSchema>;
export type ReportOptions = z.output<typeof reportOptionsSchema>;

export const DEFAULT_REPORT_OPTIONS = {
  tone: "semi-formal",
  length: "standard",
  language: "english",
  notes: "",
} as const satisfies Omit<ReportOptionsInput, "templateId">;

/** A Tiptap document from the editor. Shape-checked loosely; size-limited. */
export const tiptapDocSchema = z
  .object({
    type: z.literal("doc"),
    content: z.array(z.record(z.string(), z.unknown())).max(2000).optional(),
  })
  .refine((doc) => JSON.stringify(doc).length <= 200_000, "The report is too long to save");

export const pasteResultSchema = z.object({
  weekStart: dateOnly,
  options: reportOptionsSchema,
  text: z.string().max(100_000, "That answer is too long"),
});

export const saveReportSchema = z.object({
  weekStart: dateOnly,
  title: z.string().trim().min(1, "Give the report a title").max(300),
  content: tiptapDocSchema,
});

export const restoreVersionSchema = z.object({ versionId: z.string().trim().min(1) });

export const setReportStatusSchema = z.object({
  weekStart: dateOnly,
  status: z.enum(["DRAFT", "FINAL", "SUBMITTED"]),
});
