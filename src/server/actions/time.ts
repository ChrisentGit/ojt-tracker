"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/lib/action-result";
import { requireAuth } from "@/lib/auth";
import { parseDateOnly, toManilaDateString } from "@/lib/dates";
import { db } from "@/lib/db";
import { computeEntryMinutes } from "@/lib/hours/compute";
import { canClockIn, resolveEntryTimes, validateEntryTimes } from "@/lib/hours/rules";
import {
  clockOutSchema,
  deleteEntrySchema,
  entryFormSchema,
  updateEntrySchema,
} from "@/lib/validations/time-entry";
import { checkOverlap, sweepStaleEntries, type TimeEntryClient } from "@/server/time-entries";

/** A broken business rule; its message is safe to show. */
class RuleError extends Error {}

function firstIssue(error: { issues: { message: string }[] }) {
  return error.issues[0]?.message ?? "Please check the form";
}

/**
 * Runs time-entry changes in a Serializable transaction so concurrent requests (a double
 * tap on the clock button) can't both pass the rule checks.
 */
async function inTimeTransaction<T>(
  label: string,
  work: (tx: TimeEntryClient) => Promise<T>,
): Promise<ActionResult<T>> {
  try {
    const data = await db.$transaction((tx) => work(tx), { isolationLevel: "Serializable" });
    revalidatePath("/");
    revalidatePath("/time");
    revalidatePath("/time/dtr");
    return { ok: true, data };
  } catch (error) {
    if (error instanceof RuleError) return { ok: false, error: error.message };
    // P2034: write conflict / serialization failure → the other request won.
    if ((error as { code?: unknown } | null)?.code === "P2034") {
      return { ok: false, error: "Something else changed at the same time. Refresh and try again." };
    }
    console.error(`${label} failed`, error);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

/** Starts a CLOCK entry now (rule 5: blocked while another entry is OPEN). */
export async function clockIn(): Promise<ActionResult<{ id: string; timeIn: Date }>> {
  await requireAuth();

  return inTimeTransaction("clockIn", async (tx) => {
    await sweepStaleEntries(tx);
    const open = await tx.timeEntry.findMany({ where: { status: "OPEN" }, select: { status: true } });
    if (!canClockIn(open)) throw new RuleError("You're already clocked in");

    const now = new Date();
    const date = toManilaDateString(now);
    const overlap = await checkOverlap(tx, { date, timeIn: now, timeOut: null });
    if (overlap) throw new RuleError(overlap);

    return tx.timeEntry.create({
      data: { date: parseDateOnly(date), timeIn: now, source: "CLOCK", status: "OPEN" },
      select: { id: true, timeIn: true },
    });
  });
}

/** Closes the OPEN entry now, deducting break minutes (rule 4). */
export async function clockOut(input: unknown): Promise<ActionResult<{ minutes: number }>> {
  await requireAuth();

  const parsed = clockOutSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const { breakMinutes } = parsed.data;

  return inTimeTransaction("clockOut", async (tx) => {
    const swept = await sweepStaleEntries(tx);
    const open = await tx.timeEntry.findFirst({ where: { status: "OPEN" } });
    if (!open) {
      throw new RuleError(
        swept > 0
          ? "Your entry from an earlier day was left open. Set its time-out on the Time page."
          : "You're not clocked in",
      );
    }

    const now = new Date();
    const invalid = validateEntryTimes({ timeIn: open.timeIn, timeOut: now, breakMinutes }, now);
    if (invalid) throw new RuleError(invalid);

    const minutes = computeEntryMinutes(open.timeIn, now, breakMinutes);
    await tx.timeEntry.update({
      where: { id: open.id },
      data: { timeOut: now, breakMinutes, minutes, status: "CLOSED" },
    });
    return { minutes };
  });
}

/** Adds a closed entry by hand for a day I forgot to clock. */
export async function createManualEntry(input: unknown): Promise<ActionResult<{ id: string }>> {
  await requireAuth();

  const parsed = entryFormSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const { date, breakMinutes, note } = parsed.data;
  const { timeIn, timeOut } = resolveEntryTimes(date, parsed.data.timeIn, parsed.data.timeOut);

  const invalid = validateEntryTimes({ timeIn, timeOut, breakMinutes }, new Date());
  if (invalid) return { ok: false, error: invalid };

  return inTimeTransaction("createManualEntry", async (tx) => {
    const overlap = await checkOverlap(tx, { date, timeIn, timeOut });
    if (overlap) throw new RuleError(overlap);

    return tx.timeEntry.create({
      data: {
        date: parseDateOnly(date),
        timeIn,
        timeOut,
        breakMinutes,
        minutes: computeEntryMinutes(timeIn, timeOut, breakMinutes),
        source: "MANUAL",
        status: "CLOSED",
        note,
      },
      select: { id: true },
    });
  });
}

/** Edits a CLOSED entry, or fixes a NEEDS_FIX one by giving it a time-out (rule 6). */
export async function updateEntry(input: unknown): Promise<ActionResult<{ fixed: boolean }>> {
  await requireAuth();

  const parsed = updateEntrySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const { id, date, breakMinutes, note } = parsed.data;
  const { timeIn, timeOut } = resolveEntryTimes(date, parsed.data.timeIn, parsed.data.timeOut);

  const invalid = validateEntryTimes({ timeIn, timeOut, breakMinutes }, new Date());
  if (invalid) return { ok: false, error: invalid };

  return inTimeTransaction("updateEntry", async (tx) => {
    const existing = await tx.timeEntry.findUnique({ where: { id }, select: { status: true } });
    if (!existing) throw new RuleError("That entry no longer exists");
    if (existing.status === "OPEN") throw new RuleError("Clock out first, then edit this entry");

    const overlap = await checkOverlap(tx, { id, date, timeIn, timeOut });
    if (overlap) throw new RuleError(overlap);

    await tx.timeEntry.update({
      where: { id },
      data: {
        date: parseDateOnly(date),
        timeIn,
        timeOut,
        breakMinutes,
        minutes: computeEntryMinutes(timeIn, timeOut, breakMinutes),
        status: "CLOSED",
        note,
      },
    });
    return { fixed: existing.status === "NEEDS_FIX" };
  });
}

/** Deletes any entry, including an OPEN one started by mistake. */
export async function deleteEntry(input: unknown): Promise<ActionResult<null>> {
  await requireAuth();

  const parsed = deleteEntrySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };

  return inTimeTransaction("deleteEntry", async (tx) => {
    const { count } = await tx.timeEntry.deleteMany({ where: { id: parsed.data.id } });
    if (count === 0) throw new RuleError("That entry no longer exists");
    return null;
  });
}
