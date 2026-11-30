import { z } from "zod";
import { dateOnly } from "./common";

/** Mark one date as a holiday or day off. */
export const dayOffFormSchema = z.object({
  date: dateOnly,
  reason: z.string().trim().min(1, "Enter a reason, like Holiday or Leave").max(80, "Keep it under 80 characters"),
});

export type DayOffFormInput = z.input<typeof dayOffFormSchema>;
export type DayOffFormData = z.output<typeof dayOffFormSchema>;

export const removeDayOffSchema = z.object({ id: z.string().trim().min(1, "Missing day off") });
