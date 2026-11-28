import "server-only";
import { cache } from "react";
import { formatDateOnly, parseDateOnly, toManilaDateString } from "@/lib/dates";
import { db } from "@/lib/db";
import { dailyTotals } from "@/lib/hours/compute";
import { findMissingLogDates } from "@/lib/reports/missing-logs";
import { rankTags } from "@/lib/tags";
import { getSettings } from "@/server/queries/settings";
import { ensureStaleEntriesMarked } from "@/server/queries/time";

/** Every date that has a log (`yyyy-MM-dd`). Small: one row per OJT day. */
export const getLogDates = cache(async () => {
  const rows = await db.dailyLog.findMany({ select: { date: true }, orderBy: { date: "asc" } });
  return rows.map((r) => formatDateOnly(r.date));
});

export function getLogByDate(date: string) {
  return db.dailyLog.findUnique({ where: { date: parseDateOnly(date) } });
}

/** Rule 11: days with time entries but no log, newest first. */
export const getMissingLogDates = cache(async () => {
  await ensureStaleEntriesMarked();
  const [entries, logDates] = await Promise.all([
    db.timeEntry.findMany({ select: { date: true, status: true } }),
    getLogDates(),
  ]);
  return findMissingLogDates({
    entries: entries.map((e) => ({ date: formatDateOnly(e.date), status: e.status })),
    logDates,
    today: toManilaDateString(new Date()),
  });
});

/** Tool suggestions: tools from past logs and the OJT context, most used first. */
export const getToolSuggestions = cache(async () => {
  const [logs, settings] = await Promise.all([
    db.dailyLog.findMany({ select: { tools: true } }),
    getSettings(),
  ]);
  return rankTags([...(settings ? [settings.toolsUsed] : []), ...logs.map((l) => l.tools)]);
});

/** Credited minutes for one date (shown next to the log so I remember the day). */
export async function getCreditedMinutesOn(date: string) {
  const settings = await getSettings();
  const entries = await db.timeEntry.findMany({
    where: { date: parseDateOnly(date) },
    select: { status: true, minutes: true },
  });
  const totals = dailyTotals(
    entries.map((e) => ({ ...e, date })),
    {
      maxDailyMinutes: settings?.maxDailyMinutes ?? 480,
      countOvertime: settings?.countOvertime ?? false,
    },
  );
  return { creditedMinutes: totals.get(date)?.creditedMinutes ?? 0, entryCount: entries.length };
}
