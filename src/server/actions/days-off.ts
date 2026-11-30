"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/lib/action-result";
import { requireAuth } from "@/lib/auth";
import { formatDateOnlyLabel, parseDateOnly } from "@/lib/dates";
import { db } from "@/lib/db";
import { dayOffFormSchema, removeDayOffSchema } from "@/lib/validations/day-off";

function firstIssue(error: { issues: { message: string }[] }) {
  return error.issues[0]?.message ?? "Please check the form";
}

// Days off change the Time page, the dashboard's projected finish and the Settings count.
function revalidate() {
  revalidatePath("/");
  revalidatePath("/time");
  revalidatePath("/time/days-off");
  revalidatePath("/settings");
}

/** Marks a date as a holiday or day off (stored in the `Holiday` table). */
export async function addDayOff(input: unknown): Promise<ActionResult<{ id: string }>> {
  await requireAuth();
  const parsed = dayOffFormSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const { date, reason } = parsed.data;

  try {
    const created = await db.holiday.create({
      data: { date: parseDateOnly(date), name: reason },
      select: { id: true },
    });
    revalidate();
    return { ok: true, data: created };
  } catch (error) {
    // P2002: `date` is unique, so the day is already marked.
    if ((error as { code?: unknown } | null)?.code === "P2002") {
      const existing = await db.holiday.findUnique({ where: { date: parseDateOnly(date) } });
      const label = formatDateOnlyLabel(date, { month: "short", day: "numeric", year: "numeric" });
      return {
        ok: false,
        error: `${label} is already marked${existing ? ` (${existing.name})` : ""}. Remove it first to change the reason.`,
      };
    }
    console.error("addDayOff failed", error);
    return { ok: false, error: "Couldn't save that. Please try again." };
  }
}

export async function removeDayOff(input: unknown): Promise<ActionResult<{ id: string }>> {
  await requireAuth();
  const parsed = removeDayOffSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };

  try {
    const removed = await db.holiday.delete({ where: { id: parsed.data.id }, select: { id: true } });
    revalidate();
    return { ok: true, data: removed };
  } catch (error) {
    if ((error as { code?: unknown } | null)?.code === "P2025") {
      return { ok: false, error: "That day was already removed. Refresh the page." };
    }
    console.error("removeDayOff failed", error);
    return { ok: false, error: "Couldn't remove that. Please try again." };
  }
}
