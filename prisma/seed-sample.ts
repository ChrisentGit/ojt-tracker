// `npm run db:seed:sample`: DEV ONLY. Adds 3 weeks of sample time entries ending yesterday,
// plus daily logs for the last 2 of those weeks.
// Sample rows are tagged with SAMPLE_NOTE (entry note / start of log tasks); re-running
// replaces them and never touches real entries or logs.
// `npm run db:seed:sample -- --remove` deletes only the sample rows.
import "dotenv/config";
import { db } from "../src/lib/db";
import { formatDateOnly, formatMinutes, parseDateOnly, toManilaDateString } from "../src/lib/dates";
import { summarizeHours } from "../src/lib/hours/summary";
import { buildSampleLogs } from "../src/lib/seed-data/sample-logs";
import { SAMPLE_NOTE, buildSampleEntries, sampleDates } from "../src/lib/seed-data/sample-time";

async function removeSampleRows() {
  const [entries, logs] = await db.$transaction([
    db.timeEntry.deleteMany({ where: { note: SAMPLE_NOTE } }),
    db.dailyLog.deleteMany({ where: { tasks: { startsWith: SAMPLE_NOTE } } }),
  ]);
  return { entries: entries.count, logs: logs.count };
}

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to add sample data with NODE_ENV=production.");
  }

  if (process.argv.includes("--remove")) {
    const removed = await removeSampleRows();
    console.log(`Removed ${removed.entries} sample entries and ${removed.logs} sample logs.`);
    return;
  }

  const settings = await db.settings.findUnique({ where: { id: 1 } });
  if (!settings) throw new Error("Run the setup wizard (/setup) first, then seed sample data.");

  const holidays = new Set(
    (await db.holiday.findMany({ select: { date: true } })).map((h) => formatDateOnly(h.date)),
  );
  const calendar = { workDays: settings.workDays, holidays };
  const today = toManilaDateString(new Date());
  const dates = sampleDates(today, calendar);
  const range = { gte: parseDateOnly(dates[0]), lte: parseDateOnly(dates.at(-1)!) };

  const removed = await removeSampleRows();

  // Sample data is for an empty dev database: don't mix it with real entries or logs.
  const [realEntries, realLogs] = await Promise.all([
    db.timeEntry.count({ where: { date: range } }),
    db.dailyLog.count({ where: { date: range } }),
  ]);
  if (realEntries + realLogs > 0) {
    throw new Error(
      `You have ${realEntries} real time entries and ${realLogs} real logs between ` +
        `${dates[0]} and ${dates.at(-1)}. Sample data is meant for an empty dev database, ` +
        "so nothing was added.",
    );
  }

  const entries = buildSampleEntries(today, calendar);
  const logs = buildSampleLogs(today, calendar);
  await db.$transaction([
    db.timeEntry.createMany({
      data: entries.map((e) => ({
        date: parseDateOnly(e.date),
        timeIn: e.timeIn,
        timeOut: e.timeOut,
        breakMinutes: e.breakMinutes,
        minutes: e.minutes,
        source: e.source,
        status: "CLOSED" as const,
        note: SAMPLE_NOTE,
      })),
    }),
    db.dailyLog.createMany({
      data: logs.map((log) => ({
        date: parseDateOnly(log.date),
        tasks: log.tasks,
        achievements: log.achievements ?? null,
        learnings: log.learnings ?? null,
        challenges: log.challenges ?? null,
        tools: log.tools,
      })),
    }),
  ]);
  console.log(
    `Removed ${removed.entries} old sample entries and ${removed.logs} logs; added ` +
      `${entries.length} entries and ${logs.length} logs (${dates[0]} → ${dates.at(-1)}).`,
  );

  // What the app should show if these are the only rows (compare by hand).
  const summary = summarizeHours({
    entries: entries.map((e) => ({ date: e.date, status: "CLOSED", minutes: e.minutes })),
    settings,
    holidays,
    today,
  });
  console.log("Expected (sample data only):");
  console.log(`  Rendered      ${formatMinutes(summary.renderedMinutes)} (${summary.percent}%)`);
  console.log(`  Remaining     ${formatMinutes(summary.remainingMinutes)}`);
  console.log(`  This week     ${formatMinutes(summary.weekMinutes)}`);
  if (!summary.projection.done) {
    const { finishDate, workDaysLeft, average } = summary.projection;
    console.log(
      `  Finish        ${finishDate} (${workDaysLeft} work days at ${formatMinutes(average.minutesPerDay)}/day)`,
    );
  }
  console.log(`  Missing logs  ${dates.slice(0, 5).join(", ")}`);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
