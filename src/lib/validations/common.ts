import { z } from "zod";
import { isDateOnlyString, isTimeOfDayString } from "@/lib/dates";

/** A `yyyy-MM-dd` calendar date. */
export const dateOnly = z
  .string()
  .trim()
  .refine(isDateOnlyString, "Enter a valid date (YYYY-MM-DD)");

/** A 24-hour `HH:mm` time. */
export const timeOfDay = z.string().trim().refine(isTimeOfDayString, "Enter a valid time");

/** Optional text: trims, and turns an empty string into null. */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep it under ${max} characters`)
    .transform((value) => (value === "" ? null : value));
