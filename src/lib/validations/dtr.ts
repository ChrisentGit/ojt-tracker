import { z } from "zod";
import { dateOnly } from "@/lib/validations/common";

/** Mark or unmark one DTR period as printed or signed (rule 20). */
export const setDtrPeriodMarkSchema = z
  .object({
    start: dateOnly,
    end: dateOnly,
    mark: z.enum(["printed", "signed"]),
    done: z.boolean(),
  })
  .refine((v) => v.start <= v.end, { message: "That period's dates are reversed", path: ["end"] });

export type SetDtrPeriodMarkInput = z.input<typeof setDtrPeriodMarkSchema>;
