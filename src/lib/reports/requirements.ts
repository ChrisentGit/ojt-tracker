import { daysBetween } from "@/lib/dates";

/**
 * A requirement is "due soon" when its due date is today or within this many days.
 * Longer than reports' 2 days (rule 15): documents like a medical certificate or the
 * MOA need lead time to get signed or issued.
 */
export const REQUIREMENT_DUE_SOON_DAYS = 7;

export type RequirementStatus = "done" | "overdue" | "due_soon" | "upcoming" | "no_date";

type StatusInput = { dueDate: string | null; done: boolean };

/** Where one checklist item stands on `today` (`yyyy-MM-dd`, Manila). Done always wins. */
export function requirementStatus(item: StatusInput, today: string): RequirementStatus {
  if (item.done) return "done";
  if (!item.dueDate) return "no_date";
  const daysLeft = daysBetween(today, item.dueDate);
  if (daysLeft < 0) return "overdue";
  if (daysLeft <= REQUIREMENT_DUE_SOON_DAYS) return "due_soon";
  return "upcoming";
}

type SortInput = StatusInput & { sortOrder: number };

/**
 * Checklist order: open items first, soonest due date first, undated ones after;
 * then done items. `sortOrder` (the seed's order, then creation order) breaks ties.
 */
export function sortRequirements<T extends SortInput>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    if (!a.done) {
      if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) return a.dueDate < b.dueDate ? -1 : 1;
      if (a.dueDate && !b.dueDate) return -1;
      if (!a.dueDate && b.dueDate) return 1;
    }
    return a.sortOrder - b.sortOrder;
  });
}

export type ChecklistProgress = { done: number; total: number; percent: number };

/** "3 of 7 done". `percent` is rounded and is 0 for an empty list. */
export function checklistProgress(items: readonly { done: boolean }[]): ChecklistProgress {
  const total = items.length;
  const done = items.filter((item) => item.done).length;
  return { done, total, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
}
