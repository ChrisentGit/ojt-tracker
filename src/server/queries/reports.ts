import "server-only";
import { cache } from "react";
import { compileWeekLogs } from "@/lib/ai/compile";
import { formatDateOnly, parseDateOnly, toManilaDateString } from "@/lib/dates";
import { db } from "@/lib/db";
import { dailyTotals } from "@/lib/hours/compute";
import { type ReportStatusValue, reportDeadline, reportDueDate } from "@/lib/reports/status";
import { findOjtWeek, listOjtWeeks } from "@/lib/reports/weeks";
import { getMissingLogDates } from "@/server/queries/logs";
import { getSettings } from "@/server/queries/settings";

/** Settings plus the date range the week helpers need, or null before setup. */
export const getOjtRange = cache(async () => {
  const settings = await getSettings();
  if (!settings) return null;
  return {
    settings,
    range: {
      ojtStartDate: formatDateOnly(settings.ojtStartDate),
      expectedEndDate: settings.expectedEndDate ? formatDateOnly(settings.expectedEndDate) : null,
      today: toManilaDateString(new Date()),
    },
  };
});

export type ReportListStatus = ReportStatusValue;

/** Every OJT week so far, newest first, with its log count, report status and due date. */
export const getReportWeeks = cache(async () => {
  const ojt = await getOjtRange();
  if (!ojt) return null;
  const weeks = listOjtWeeks(ojt.range);
  if (weeks.length === 0) return { startDate: ojt.range.ojtStartDate, weeks: [] };

  const [logs, reports] = await Promise.all([
    db.dailyLog.findMany({
      where: {
        date: { gte: parseDateOnly(weeks[0].weekStart), lte: parseDateOnly(weeks.at(-1)!.weekEnd) },
      },
      select: { date: true },
    }),
    db.weeklyReport.findMany({ select: { weekStart: true, status: true } }),
  ]);
  const logDates = logs.map((l) => formatDateOnly(l.date));
  const statusByWeek = new Map(reports.map((r) => [formatDateOnly(r.weekStart), r.status]));

  return {
    startDate: ojt.range.ojtStartDate,
    weeks: weeks
      .map((week) => {
        const status = (statusByWeek.get(week.weekStart) ?? "NOT_STARTED") as ReportListStatus;
        const dueDate = reportDueDate(week.weekStart, ojt.settings.reportDueOffsetDays);
        return {
          ...week,
          logCount: logDates.filter((d) => d >= week.weekStart && d <= week.weekEnd).length,
          status,
          dueDate,
          deadline: reportDeadline({ status, dueDate, today: ojt.range.today }),
        };
      })
      .reverse(),
  };
});

/** Everything `/reports/[week]` needs, or null if `weekStart` isn't an OJT week. */
export async function getReportPageData(weekStart: string) {
  const ojt = await getOjtRange();
  if (!ojt) return null;
  const week = findOjtWeek(weekStart, ojt.range);
  if (!week) return null;

  const { settings } = ojt;
  const inWeek = { gte: parseDateOnly(week.weekStart), lte: parseDateOnly(week.weekEnd) };
  const [logs, entries, templates, report, missing] = await Promise.all([
    db.dailyLog.findMany({ where: { date: inWeek } }),
    db.timeEntry.findMany({ where: { date: inWeek }, select: { date: true, status: true, minutes: true } }),
    db.reportTemplate.findMany({ orderBy: { name: "asc" } }),
    db.weeklyReport.findUnique({
      where: { weekStart: parseDateOnly(week.weekStart) },
      include: {
        versions: {
          orderBy: { createdAt: "desc" },
          select: { id: true, source: true, createdAt: true, options: true },
        },
      },
    }),
    getMissingLogDates(),
  ]);

  const totals = dailyTotals(
    entries.map((e) => ({ ...e, date: formatDateOnly(e.date) })),
    settings,
  );
  const days = compileWeekLogs({
    logs: logs.map((l) => ({ ...l, date: formatDateOnly(l.date) })),
    creditedByDate: new Map([...totals.values()].map((d) => [d.date, d.creditedMinutes])),
    weekStart: week.weekStart,
    weekEnd: week.weekEnd,
  });

  const defaultTemplateId =
    report?.templateId ??
    templates.find((t) => t.id === settings.defaultTemplateId)?.id ??
    templates[0]?.id ??
    null;

  return {
    week,
    days,
    missingInWeek: missing.filter((d) => d >= week.weekStart && d <= week.weekEnd).sort(),
    templates: templates.map((t) => ({ id: t.id, name: t.name, sections: t.sections })),
    defaultTemplateId,
    context: {
      companyName: settings.companyName,
      companyOverview: settings.companyOverview,
      department: settings.department,
      roleTitle: settings.roleTitle,
      supervisorName: settings.supervisorName,
      assignment: settings.assignment,
      toolsUsed: settings.toolsUsed,
      extraContext: settings.extraContext,
    },
    report,
  };
}
