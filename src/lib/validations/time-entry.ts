import { z } from "zod";
import { dateOnly, optionalText, timeOfDay } from "./common";

const breakMinutes = z
  .number({ error: "Enter a number" })
  .int("Use whole minutes")
  .min(0, "Can't be negative")
  .max(720, "At most 720 minutes");

const entryId = z.string().trim().min(1, "Missing entry");

/** Clock-out from the dashboard. */
export const clockOutSchema = z.object({ breakMinutes });

/**
 * A closed entry entered by hand (manual entry, edit, or fixing a NEEDS_FIX entry).
 * `date` is the Manila date of the time-in; a time-out at or before the time-in is
 * read as the next day (see `resolveEntryTimes`).
 */
export const entryFormSchema = z.object({
  date: dateOnly,
  timeIn: timeOfDay,
  timeOut: timeOfDay,
  breakMinutes,
  note: optionalText(500),
});

export type EntryFormInput = z.input<typeof entryFormSchema>;
export type EntryFormData = z.output<typeof entryFormSchema>;

export const updateEntrySchema = entryFormSchema.extend({ id: entryId });

export const deleteEntrySchema = z.object({ id: entryId });
