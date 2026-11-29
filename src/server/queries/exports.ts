import "server-only";
import { formatDateOnly, parseDateOnly } from "@/lib/dates";
import { db } from "@/lib/db";
import { buildDtrSheet } from "@/lib/exports/dtr-sheet";
import { selectCompilationReports } from "@/lib/exports/files";
import { tiptapToBlocks } from "@/lib/exports/report-blocks";
import type { ExportProfile, ReportExport } from "@/lib/exports/types";
import { dailyTotals, sumCredited } from "@/lib/hours/compute";
import { formatDtrPeriod, listDtrPeriods } from "@/lib/reports/dtr-periods";
import { findOjtWeek, formatWeekRange, listOjtWeeks } from "@/lib/reports/weeks";
import { getOjtRange } from "@/server/queries/reports";
import { ensureStaleEntriesMarked } from "@/server/queries/time";

type Settings = NonNullable<Awaited<ReturnType<typeof getOjtRange>>>["settings"];

function toProfile(settings: Settings): ExportProfile {
  return {
    studentName: settings.studentName,
    schoolName: settings.schoolName,
    course: settings.course,
    companyName: settings.companyName,
    department: settings.department,
    roleTitle: settings.roleTitle,
    supervisorName: settings.supervisorName,
  };
}

/** Credited minutes per day for CLOSED entries in `[from, to]`. */
async function creditedTotals(settings: Settings, from: string, to: string) {
  const entries = await db.timeEntry.findMany({
    where: { date: { gte: parseDateOnly(from), lte: parseDateOnly(to) } },
    select: { date: true, status: true, minutes: true },
  });
  return dailyTotals(
    entries.map((e) => ({ ...e, date: formatDateOnly(e.date) })),
    settings,
  );
}

/** One DTR period's sheet, or null if `start`–`end` isn't one of my DTR periods. */
export async function getDtrExport(start: string, end: string) {
  const ojt = await getOjtRange();
  if (!ojt) return null;
  const { settings, range } = ojt;
  const period = listDtrPeriods({ ...range, type: settings.dtrPeriod }).find(
    (p) => p.start === start && p.end === end,
  );
  if (!period) return null;

  await ensureStaleEntriesMarked();
  const span = { gte: parseDateOnly(start), lte: parseDateOnly(end) };
  const [entries, holidays] = await Promise.all([
    db.timeEntry.findMany({ where: { date: span }, orderBy: { timeIn: "asc" } }),
    db.holiday.findMany({ where: { date: span } }),
  ]);

  return {
    profile: toProfile(settings),
    periodLabel: formatDtrPeriod(period),
    sheet: buildDtrSheet({
      period,
      entries: entries.map((e) => ({ ...e, date: formatDateOnly(e.date) })),
      holidays: new Map(holidays.map((h) => [formatDateOnly(h.date), h.name])),
      workDays: settings.workDays,
      credit: settings,
    }),
  };
}

/** One week's saved report, ready to render, or null if that week has no report. */
export async function getReportExport(weekStart: string) {
  const ojt = await getOjtRange();
  if (!ojt) return null;
  const week = findOjtWeek(weekStart, ojt.range);
  if (!week) return null;

  const report = await db.weeklyReport.findUnique({ where: { weekStart: parseDateOnly(week.weekStart) } });
  if (!report) return null;
  const totals = await creditedTotals(ojt.settings, week.weekStart, week.weekEnd);

  const data: ReportExport = {
    weekNumber: week.weekNumber,
    rangeLabel: formatWeekRange(week.weekStart, week.weekEnd),
    creditedMinutes: sumCredited(totals.values()),
    title: report.title,
    blocks: tiptapToBlocks(report.content),
  };
  return { profile: toProfile(ojt.settings), report: data, status: report.status };
}

/** Every FINAL/SUBMITTED report in week order, plus the cover page details. */
export async function getCompilationExport() {
  const ojt = await getOjtRange();
  if (!ojt) return null;
  const { settings, range } = ojt;
  const weeks = listOjtWeeks(range);
  const weekByStart = new Map(weeks.map((w) => [w.weekStart, w]));

  const rows = await db.weeklyReport.findMany({ select: { weekStart: true, status: true, title: true, content: true } });
  const picked = selectCompilationReports(
    rows
      .map((r) => ({ ...r, weekStart: formatDateOnly(r.weekStart) }))
      .filter((r) => weekByStart.has(r.weekStart)),
  );

  const end = range.expectedEndDate && range.expectedEndDate < range.today ? range.expectedEndDate : range.today;
  const totals = await creditedTotals(settings, range.ojtStartDate, end);

  const reports: ReportExport[] = picked.map((r) => {
    const week = weekByStart.get(r.weekStart)!;
    return {
      weekNumber: week.weekNumber,
      rangeLabel: formatWeekRange(week.weekStart, week.weekEnd),
      creditedMinutes: sumCredited(totals.values(), { from: week.weekStart, to: week.weekEnd }),
      title: r.title,
      blocks: tiptapToBlocks(r.content),
    };
  });

  return {
    profile: toProfile(settings),
    reports,
    cover: {
      ojtRangeLabel: formatWeekRange(range.ojtStartDate, range.expectedEndDate ?? end),
      totalCreditedMinutes: sumCredited(totals.values()),
    },
  };
}

/** Everything in the database, for the "Export all data (JSON)" backup (PLAN.md §10). */
export async function getBackupData() {
  const [settings, timeEntries, dailyLogs, weeklyReports, reportTemplates, dtrPeriods, requirements, holidays] =
    await Promise.all([
      db.settings.findUnique({ where: { id: 1 } }),
      db.timeEntry.findMany({ orderBy: { timeIn: "asc" } }),
      db.dailyLog.findMany({ orderBy: { date: "asc" } }),
      db.weeklyReport.findMany({ orderBy: { weekStart: "asc" }, include: { versions: { orderBy: { createdAt: "asc" } } } }),
      db.reportTemplate.findMany(),
      db.dtrPeriod.findMany({ orderBy: { start: "asc" } }),
      db.requirement.findMany({ orderBy: { sortOrder: "asc" } }),
      db.holiday.findMany({ orderBy: { date: "asc" } }),
    ]);
  return { settings, timeEntries, dailyLogs, weeklyReports, reportTemplates, dtrPeriods, requirements, holidays };
}
