"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/lib/action-result";
import { requireAuth } from "@/lib/auth";
import { parseDateOnly } from "@/lib/dates";
import { db } from "@/lib/db";
import {
  deleteRequirementSchema,
  requirementFormSchema,
  setRequirementDoneSchema,
  updateRequirementSchema,
  type RequirementFormData,
} from "@/lib/validations/requirement";

function firstIssue(error: { issues: { message: string }[] }) {
  return error.issues[0]?.message ?? "Please check the form";
}

function toRow(data: RequirementFormData) {
  return {
    name: data.name,
    notes: data.notes,
    dueDate: data.dueDate ? parseDateOnly(data.dueDate) : null,
    fileUrl: data.fileUrl,
  };
}

/** Runs a checklist write and maps failures to a message that's safe to show. */
async function run<T>(label: string, work: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    const data = await work();
    revalidatePath("/checklist");
    revalidatePath("/settings");
    return { ok: true, data };
  } catch (error) {
    // P2025: the row is gone (deleted in another tab).
    if ((error as { code?: unknown } | null)?.code === "P2025") {
      return { ok: false, error: "That item no longer exists. Refresh the page." };
    }
    console.error(`${label} failed`, error);
    return { ok: false, error: "Couldn't save that. Please try again." };
  }
}

/** Adds a checklist item at the end of the seed/creation order. */
export async function createRequirement(input: unknown): Promise<ActionResult<{ id: string }>> {
  await requireAuth();
  const parsed = requirementFormSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };

  return run("createRequirement", async () => {
    const last = await db.requirement.aggregate({ _max: { sortOrder: true } });
    const created = await db.requirement.create({
      data: { ...toRow(parsed.data), sortOrder: (last._max.sortOrder ?? -1) + 1 },
      select: { id: true },
    });
    return created;
  });
}

export async function updateRequirement(input: unknown): Promise<ActionResult<{ id: string }>> {
  await requireAuth();
  const parsed = updateRequirementSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const { id, ...data } = parsed.data;

  return run("updateRequirement", () =>
    db.requirement.update({ where: { id }, data: toRow(data), select: { id: true } }),
  );
}

/** Ticks or unticks an item. Ticking records when; unticking clears it. */
export async function setRequirementDone(input: unknown): Promise<ActionResult<{ done: boolean }>> {
  await requireAuth();
  const parsed = setRequirementDoneSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const { id, done } = parsed.data;

  return run("setRequirementDone", async () => {
    await db.requirement.update({ where: { id }, data: { doneAt: done ? new Date() : null } });
    return { done };
  });
}

export async function deleteRequirement(input: unknown): Promise<ActionResult<{ id: string }>> {
  await requireAuth();
  const parsed = deleteRequirementSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };

  return run("deleteRequirement", () =>
    db.requirement.delete({ where: { id: parsed.data.id }, select: { id: true } }),
  );
}
