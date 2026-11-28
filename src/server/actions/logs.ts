"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/lib/action-result";
import { requireAuth } from "@/lib/auth";
import { parseDateOnly, toManilaDateString } from "@/lib/dates";
import { db } from "@/lib/db";
import { dailyLogSchema, deleteDailyLogSchema } from "@/lib/validations/daily-log";

function firstIssue(error: { issues: { message: string }[] }) {
  return error.issues[0]?.message ?? "Please check the form";
}

/** Creates or updates the log for a date (rule 11: one per date). */
export async function saveDailyLog(input: unknown): Promise<ActionResult<{ created: boolean }>> {
  await requireAuth();

  const parsed = dailyLogSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const { date, ...fields } = parsed.data;

  if (date > toManilaDateString(new Date())) {
    return { ok: false, error: "You can't log a day that hasn't happened yet" };
  }

  try {
    const day = parseDateOnly(date);
    const existing = await db.dailyLog.findUnique({ where: { date: day }, select: { id: true } });
    await db.dailyLog.upsert({
      where: { date: day },
      create: { date: day, ...fields },
      update: fields,
    });
    revalidatePath("/logs");
    revalidatePath("/");
    return { ok: true, data: { created: !existing } };
  } catch (error) {
    console.error("saveDailyLog failed", error);
    return { ok: false, error: "Couldn't save your log. Please try again." };
  }
}

export async function deleteDailyLog(input: unknown): Promise<ActionResult<null>> {
  await requireAuth();

  const parsed = deleteDailyLogSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };

  try {
    const { count } = await db.dailyLog.deleteMany({ where: { date: parseDateOnly(parsed.data.date) } });
    if (count === 0) return { ok: false, error: "That log no longer exists" };
    revalidatePath("/logs");
    revalidatePath("/");
    return { ok: true, data: null };
  } catch (error) {
    console.error("deleteDailyLog failed", error);
    return { ok: false, error: "Couldn't delete the log. Please try again." };
  }
}
