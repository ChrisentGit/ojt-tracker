import "server-only";
import { cache } from "react";
import { formatDateOnly, parseDateOnly } from "@/lib/dates";
import { db } from "@/lib/db";
import { listDtrPeriods, summarizeDtrPeriods } from "@/lib/reports/dtr-periods";
import { getOjtRange } from "@/server/queries/reports";
import { ensureStaleEntriesMarked } from "@/server/queries/time";

/**
 * Every DTR period of the OJT so far (rule 20), oldest first, with hours and printed/signed marks.
 * `DtrPeriod` rows only exist once I mark one, so periods are generated from the start date.
 */
export const getDtrPeriods = cache(async () => {
  const ojt = await getOjtRange();
  if (!ojt) return null;
  const { settings, range } = ojt;
  const periods = listDtrPeriods({ ...range, type: settings.dtrPeriod });
  if (periods.length === 0) return { type: settings.dtrPeriod, periods: [] };

  await ensureStaleEntriesMarked();
  const span = { gte: parseDateOnly(periods[0].start), lte: parseDateOnly(periods.at(-1)!.end) };
  const [marks, entries] = await Promise.all([
    db.dtrPeriod.findMany({ where: { start: span } }),
    db.timeEntry.findMany({ where: { date: span }, select: { date: true, status: true, minutes: true } }),
  ]);

  return {
    type: settings.dtrPeriod,
    periods: summarizeDtrPeriods({
      periods,
      marks: marks.map((m) => ({ ...m, start: formatDateOnly(m.start), end: formatDateOnly(m.end) })),
      entries: entries.map((e) => ({ ...e, date: formatDateOnly(e.date) })),
      credit: settings,
      today: range.today,
    }),
  };
});
