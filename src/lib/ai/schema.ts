import { z } from "zod";

/** Optional text the model may send as a string, empty string, null, or not at all. */
const optionalString = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((value) => (value ? value : undefined));

const listOf = <T extends z.ZodType>(item: T, max: number) =>
  z
    .array(item)
    .max(max)
    .nullish()
    .transform((value) => value ?? []);

/** The structured weekly report the AI must return (PLAN.md §4 Output). */
export const reportJsonSchema = z.object({
  title: z.string().trim().min(1, "title is empty").max(300),
  summary: z.string().trim().max(5000),
  sections: z
    .array(
      z.object({
        heading: z.string().trim().min(1, "a section heading is empty").max(200),
        // Empty is allowed: the prompt asks for "" when a section has no supporting facts.
        body: z.string().trim().max(10000),
      }),
    )
    .min(1, "sections is empty")
    .max(20),
  highlights: listOf(z.string().trim().min(1).max(1000), 30),
  learnings: listOf(z.string().trim().min(1).max(1000), 30),
  challenges: listOf(
    z.object({
      issue: z.string().trim().min(1).max(1000),
      resolution: optionalString(1000),
    }),
    20,
  ),
  plansNextWeek: optionalString(3000),
});

export type ReportJson = z.output<typeof reportJsonSchema>;
