"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/lib/action-result";
import { requireAuth } from "@/lib/auth";
import { parseDateOnly } from "@/lib/dates";
import { db } from "@/lib/db";
import { DEFAULT_TEMPLATE_ID } from "@/lib/seed-data/templates";
import { contextSchema } from "@/lib/validations/context";
import { settingsInputSchema } from "@/lib/validations/settings";

/** Saves the OJT context fields (used by /settings). Settings must already exist. */
export async function saveContext(input: unknown): Promise<ActionResult<null>> {
  await requireAuth();

  const parsed = contextSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the form" };
  }

  try {
    const { count } = await db.settings.updateMany({ where: { id: 1 }, data: parsed.data });
    if (count === 0) return { ok: false, error: "Finish the setup wizard first" };
    revalidatePath("/", "layout");
    return { ok: true, data: null };
  } catch (error) {
    console.error("saveContext failed", error);
    return { ok: false, error: "Couldn't save your context. Please try again." };
  }
}

/** Creates or updates the single Settings row (used by /setup). */
export async function saveSettings(input: unknown): Promise<ActionResult<{ created: boolean }>> {
  await requireAuth();

  const parsed = settingsInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the form" };
  }

  const { ojtStartDate, expectedEndDate, ...rest } = parsed.data;
  const values = {
    ...rest,
    ojtStartDate: parseDateOnly(ojtStartDate),
    expectedEndDate: expectedEndDate ? parseDateOnly(expectedEndDate) : null,
  };

  try {
    const existing = await db.settings.findUnique({ where: { id: 1 }, select: { id: true } });

    if (existing) {
      await db.settings.update({ where: { id: 1 }, data: values });
    } else {
      // First run: point at the seeded default template if `npm run db:seed` has been run.
      const template = await db.reportTemplate.findUnique({
        where: { id: DEFAULT_TEMPLATE_ID },
        select: { id: true },
      });
      await db.settings.create({
        data: { id: 1, ...values, defaultTemplateId: template?.id ?? null },
      });
    }

    revalidatePath("/", "layout");
    return { ok: true, data: { created: !existing } };
  } catch (error) {
    console.error("saveSettings failed", error);
    return { ok: false, error: "Couldn't save your settings. Please try again." };
  }
}
