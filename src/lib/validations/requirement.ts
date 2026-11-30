import { z } from "zod";
import { isDateOnlyString } from "@/lib/dates";
import { optionalText } from "./common";

/**
 * Normalizes a pasted file link. Adds `https://` when there's no scheme (people often copy
 * "drive.google.com/…"). Returns null unless it's an http(s) URL with a dotted host, so
 * `javascript:` and other schemes can never end up in an <a href>.
 */
export function normalizeFileLink(value: string): string | null {
  const trimmed = value.trim();
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!url.hostname.includes(".")) return null;
    return url.toString();
  } catch {
    return null;
  }
}

const requirementId = z.string().trim().min(1, "Missing checklist item");

const optionalDate = z
  .string()
  .trim()
  .refine((value) => value === "" || isDateOnlyString(value), "Enter a valid date (YYYY-MM-DD)")
  .transform((value) => (value === "" ? null : value));

const fileLink = z
  .string()
  .trim()
  .max(2000, "That link is too long")
  .refine(
    (value) => value === "" || normalizeFileLink(value) !== null,
    "Paste a full link, like https://drive.google.com/…",
  )
  .transform((value) => (value === "" ? null : normalizeFileLink(value)));

/** Add or edit a checklist item. Everything but the name is optional. */
export const requirementFormSchema = z.object({
  name: z.string().trim().min(1, "Enter a name").max(120, "Keep it under 120 characters"),
  dueDate: optionalDate,
  fileUrl: fileLink,
  notes: optionalText(1000),
});

export type RequirementFormInput = z.input<typeof requirementFormSchema>;
export type RequirementFormData = z.output<typeof requirementFormSchema>;

export const updateRequirementSchema = requirementFormSchema.extend({ id: requirementId });

export const setRequirementDoneSchema = z.object({ id: requirementId, done: z.boolean() });

export const deleteRequirementSchema = z.object({ id: requirementId });
