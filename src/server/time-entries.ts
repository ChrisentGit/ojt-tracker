import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import {
  addDaysToDateString,
  formatDateOnly,
  formatInManila,
  parseDateOnly,
  toManilaDateString,
} from "@/lib/dates";
import { findOverlap, type EntryLike } from "@/lib/hours/rules";

/** The db client or an interactive-transaction client; both expose the same delegate. */
export type TimeEntryClient = Pick<PrismaClient, "timeEntry">;

/**
 * Rule 6, applied lazily: every OPEN entry from before today (Manila) becomes NEEDS_FIX.
 * Runs before time queries and actions, so no cron job is needed. Returns how many changed.
 */
export async function sweepStaleEntries(client: TimeEntryClient, now = new Date()) {
  const today = parseDateOnly(toManilaDateString(now));
  const { count } = await client.timeEntry.updateMany({
    where: { status: "OPEN", date: { lt: today } },
    data: { status: "NEEDS_FIX" },
  });
  return count;
}

function toEntryLike(row: { id: string; date: Date; timeIn: Date; timeOut: Date | null }) {
  return { id: row.id, date: formatDateOnly(row.date), timeIn: row.timeIn, timeOut: row.timeOut };
}

/**
 * Rule 7: returns a human-readable error if the candidate overlaps an existing entry,
 * else null. Entries span < 24h and open ones end with their day, so only the
 * neighboring days can overlap.
 */
export async function checkOverlap(
  client: TimeEntryClient,
  candidate: Omit<EntryLike, "id"> & { id?: string },
): Promise<string | null> {
  const rows = await client.timeEntry.findMany({
    where: {
      date: {
        gte: parseDateOnly(addDaysToDateString(candidate.date, -1)),
        lte: parseDateOnly(addDaysToDateString(candidate.date, 1)),
      },
    },
    select: { id: true, date: true, timeIn: true, timeOut: true },
  });
  const clash = findOverlap(candidate, rows.map(toEntryLike));
  if (!clash) return null;

  const start = formatInManila(clash.timeIn, "MMM d, h:mm a");
  const end = clash.timeOut ? formatInManila(clash.timeOut, "h:mm a") : "still open";
  return `That overlaps another entry (${start} – ${end})`;
}
