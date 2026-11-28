import "server-only";
import { cache } from "react";
import { addDaysToDateString, parseDateOnly } from "@/lib/dates";
import { db } from "@/lib/db";
import { sweepStaleEntries } from "@/server/time-entries";

/** Applies rule 6 once per request before anything reads time entries. */
export const ensureStaleEntriesMarked = cache(() => sweepStaleEntries(db));

/** The single OPEN entry (rule 5), or null. */
export const getOpenEntry = cache(async () => {
  await ensureStaleEntriesMarked();
  return db.timeEntry.findFirst({ where: { status: "OPEN" } });
});

/** All entries dated in the Monday–Sunday week starting at `weekStart` (`yyyy-MM-dd`). */
export async function getWeekEntries(weekStart: string) {
  await ensureStaleEntriesMarked();
  return db.timeEntry.findMany({
    where: {
      date: {
        gte: parseDateOnly(weekStart),
        lte: parseDateOnly(addDaysToDateString(weekStart, 6)),
      },
    },
    orderBy: { timeIn: "asc" },
  });
}

/** Entries waiting for a manual time-out, oldest first. */
export const getNeedsFixEntries = cache(async () => {
  await ensureStaleEntriesMarked();
  return db.timeEntry.findMany({ where: { status: "NEEDS_FIX" }, orderBy: { timeIn: "asc" } });
});
