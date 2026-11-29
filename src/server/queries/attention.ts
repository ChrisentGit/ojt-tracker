import "server-only";
import { cache } from "react";
import { formatDateOnly, toManilaDateString } from "@/lib/dates";
import { buildAttentionItems } from "@/lib/reports/attention";
import { getDtrPeriods } from "@/server/queries/dtr";
import { getMissingLogDates } from "@/server/queries/logs";
import { getReportWeeks } from "@/server/queries/reports";
import { getNeedsFixEntries } from "@/server/queries/time";

/** The dashboard's "Needs attention" list; all the rules live in `buildAttentionItems`. */
export const getAttentionItems = cache(async () => {
  const [reports, missingLogDates, needsFix, dtr] = await Promise.all([
    getReportWeeks(),
    getMissingLogDates(),
    getNeedsFixEntries(),
    getDtrPeriods(),
  ]);

  return buildAttentionItems({
    today: toManilaDateString(new Date()),
    needsFixDates: needsFix.map((e) => formatDateOnly(e.date)),
    reportWeeks: reports?.weeks ?? [],
    missingLogDates,
    unsignedPeriods: dtr?.periods.filter((p) => p.needsSignature) ?? [],
  });
});
