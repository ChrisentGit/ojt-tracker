import "server-only";
import { cache } from "react";
import { formatDateOnly, toManilaDateString } from "@/lib/dates";
import { db } from "@/lib/db";
import {
  checklistProgress,
  requirementStatus,
  sortRequirements,
  type ChecklistProgress,
  type RequirementStatus,
} from "@/lib/reports/requirements";

export type ChecklistItem = {
  id: string;
  name: string;
  notes: string | null;
  /** `yyyy-MM-dd` or null. */
  dueDate: string | null;
  done: boolean;
  /** When it was ticked, as an ISO string (Manila formatting happens in the UI). */
  doneAt: string | null;
  fileUrl: string | null;
  sortOrder: number;
  status: RequirementStatus;
};

/** Every requirement in checklist order with its status for today, plus the progress count. */
export const getChecklist = cache(
  async (): Promise<{ items: ChecklistItem[]; progress: ChecklistProgress; today: string }> => {
    const today = toManilaDateString(new Date());
    const rows = await db.requirement.findMany();
    const items = sortRequirements(
      rows.map((row) => {
        const base = {
          id: row.id,
          name: row.name,
          notes: row.notes,
          dueDate: row.dueDate ? formatDateOnly(row.dueDate) : null,
          done: row.doneAt !== null,
          doneAt: row.doneAt?.toISOString() ?? null,
          fileUrl: row.fileUrl,
          sortOrder: row.sortOrder,
        };
        return { ...base, status: requirementStatus(base, today) };
      }),
    );
    return { items, progress: checklistProgress(items), today };
  },
);
