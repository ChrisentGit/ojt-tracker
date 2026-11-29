"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/lib/action-result";
import { requireAuth } from "@/lib/auth";
import { parseDateOnly } from "@/lib/dates";
import { db } from "@/lib/db";
import { applyDtrMark, listDtrPeriods } from "@/lib/reports/dtr-periods";
import { setDtrPeriodMarkSchema } from "@/lib/validations/dtr";
import { getOjtRange } from "@/server/queries/reports";

function firstIssue(error: { issues: { message: string }[] }) {
  return error.issues[0]?.message ?? "Please check the form";
}

/** Marks a DTR period as printed / signed, or clears the mark (rule 20; see `applyDtrMark`). */
export async function setDtrPeriodMark(
  input: unknown,
): Promise<ActionResult<{ printed: boolean; signed: boolean }>> {
  await requireAuth();
  const parsed = setDtrPeriodMarkSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const { start, end, mark, done } = parsed.data;

  try {
    const ojt = await getOjtRange();
    const periods = ojt ? listDtrPeriods({ ...ojt.range, type: ojt.settings.dtrPeriod }) : [];
    if (!periods.some((p) => p.start === start && p.end === end)) {
      return { ok: false, error: "That isn't one of your DTR periods" };
    }

    const key = { start: parseDateOnly(start), end: parseDateOnly(end) };
    const existing = await db.dtrPeriod.findUnique({ where: { start_end: key } });
    const { printedAt, signedAt } = applyDtrMark(
      { printedAt: existing?.printedAt ?? null, signedAt: existing?.signedAt ?? null },
      { mark, done, now: new Date() },
    );

    await db.dtrPeriod.upsert({
      where: { start_end: key },
      create: { ...key, printedAt, signedAt },
      update: { printedAt, signedAt },
    });
    revalidatePath("/time/dtr");
    revalidatePath("/");
    return { ok: true, data: { printed: printedAt !== null, signed: signedAt !== null } };
  } catch (error) {
    console.error("setDtrPeriodMark failed", error);
    return { ok: false, error: "Couldn't save that. Please try again." };
  }
}
