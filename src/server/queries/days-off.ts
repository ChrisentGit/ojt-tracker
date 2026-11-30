import "server-only";
import { cache } from "react";
import { formatDateOnly, parseDateOnly } from "@/lib/dates";
import { db } from "@/lib/db";
import type { DayOff } from "@/lib/hours/days-off";

/** Every holiday and day off (the `Holiday` table), oldest first. */
export const getDaysOff = cache(async (): Promise<DayOff[]> => {
  const rows = await db.holiday.findMany({ orderBy: { date: "asc" } });
  return rows.map((row) => ({ id: row.id, date: formatDateOnly(row.date), reason: row.name }));
});

/** Reason by date for `start`..`end` (inclusive, `yyyy-MM-dd`), for the Time page's week. */
export async function getDaysOffBetween(start: string, end: string): Promise<Map<string, string>> {
  const rows = await db.holiday.findMany({
    where: { date: { gte: parseDateOnly(start), lte: parseDateOnly(end) } },
  });
  return new Map(rows.map((row) => [formatDateOnly(row.date), row.name]));
}
