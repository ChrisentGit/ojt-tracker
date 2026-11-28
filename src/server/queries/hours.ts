import "server-only";
import { cache } from "react";
import { formatDateOnly, toManilaDateString } from "@/lib/dates";
import { db } from "@/lib/db";
import { summarizeHours } from "@/lib/hours/summary";
import { getSettings } from "@/server/queries/settings";
import { ensureStaleEntriesMarked } from "@/server/queries/time";

/** Loads what the hours engine needs; all math happens in `summarizeHours` (lib/hours). */
export const getHoursSummary = cache(async () => {
  const settings = await getSettings();
  if (!settings) return null;
  await ensureStaleEntriesMarked();

  const [entries, holidays] = await Promise.all([
    db.timeEntry.findMany({
      where: { status: "CLOSED" },
      select: { date: true, status: true, minutes: true },
    }),
    db.holiday.findMany({ select: { date: true } }),
  ]);

  return summarizeHours({
    entries: entries.map((e) => ({ ...e, date: formatDateOnly(e.date) })),
    settings,
    holidays: new Set(holidays.map((h) => formatDateOnly(h.date))),
    today: toManilaDateString(new Date()),
  });
});
