import { z } from "zod";
import { MAX_TAGS, normalizeTags } from "@/lib/tags";
import { dateOnly, optionalText } from "./common";

export const tagList = z
  .array(z.string())
  .max(MAX_TAGS * 2, "Too many tags")
  .transform((tags) => normalizeTags(tags));

/** One daily log (rule 11: at most one per date, so saving the same date updates it). */
export const dailyLogSchema = z.object({
  date: dateOnly,
  tasks: z
    .string()
    .trim()
    .min(1, "Write at least one task you did")
    .max(5000, "Keep it under 5000 characters"),
  achievements: optionalText(5000),
  learnings: optionalText(5000),
  challenges: optionalText(5000),
  tools: tagList,
});

export type DailyLogInput = z.input<typeof dailyLogSchema>;
export type DailyLogData = z.output<typeof dailyLogSchema>;

export const deleteDailyLogSchema = z.object({ date: dateOnly });
