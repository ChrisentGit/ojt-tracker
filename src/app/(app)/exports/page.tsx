import {
  BookOpen,
  CalendarCheck,
  CalendarClock,
  CircleAlert,
  DatabaseBackup,
  FilePen,
  FileText,
  Signature,
} from "lucide-react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { DownloadLink, exportUrls } from "@/components/exports/download-link";
import { PaperSizeToggle } from "@/components/exports/paper-size-toggle";
import { ReportStatusBadge } from "@/components/reports/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMinutes } from "@/lib/dates";
import { PAPER_COOKIE, toPaperSize } from "@/lib/exports/files";
import { formatDtrPeriod } from "@/lib/reports/dtr-periods";
import { formatWeekRange } from "@/lib/reports/weeks";
import { getDtrPeriods } from "@/server/queries/dtr";
import { getReportWeeks } from "@/server/queries/reports";
import { getSettings } from "@/server/queries/settings";

export const metadata: Metadata = { title: "Exports · OJT Tracker" };

function Section({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: typeof FileText;
  title: string;
  description: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon className="size-4 text-muted-foreground" />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

export default async function ExportsPage() {
  const [settings, dtr, reports, cookieStore] = await Promise.all([
    getSettings(),
    getDtrPeriods(),
    getReportWeeks(),
    cookies(),
  ]);
  if (!settings || !dtr || !reports) return null; // the layout already redirects to /setup

  const paper = toPaperSize(cookieStore.get(PAPER_COOKIE)?.value);
  const periods = [...dtr.periods].reverse(); // newest first
  const written = reports.weeks.filter((w) => w.status !== "NOT_STARTED");
  const compiled = written.filter((w) => w.status === "FINAL" || w.status === "SUBMITTED").length;
  const missingInfo = !settings.studentName || !settings.schoolName || !settings.course;

  return (
    <>
      <PageHeader title="Exports" description="Printable DTRs, reports, and a backup of everything." />

      {missingInfo && (
        <Link
          href="/setup"
          className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/5 p-3 text-sm"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0 text-warning" />
          <span>
            <span className="font-medium">Add your name, school and course.</span>{" "}
            <span className="text-muted-foreground">
              They go on every DTR and report header. Open the setup wizard → You &amp; company.
            </span>
          </span>
        </Link>
      )}

      <Section icon={FileText} title="Paper size" description="Used for every PDF and Word download on this device.">
        <PaperSizeToggle initial={paper} />
      </Section>

      <Section
        icon={CalendarCheck}
        title="DTR sheets"
        description={
          <>
            One PDF per period with daily times, totals and signature lines.{" "}
            <Link href="/time/dtr" className="text-primary underline-offset-4 hover:underline">
              Mark printed &amp; signed
            </Link>
          </>
        }
      >
        {periods.length === 0 ? (
          <EmptyState variant="inline" icon={CalendarClock} title="No DTR periods yet" description="They show up once your OJT starts." />
        ) : (
          <ul className="divide-y">
            {periods.map((period) => {
              const label = formatDtrPeriod(period);
              return (
                <li key={period.start} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                      {label}
                      {period.signedAt ? (
                        <Badge variant="secondary">
                          <Signature />
                          Signed
                        </Badge>
                      ) : period.needsSignature ? (
                        <Badge variant="destructive">Needs signature</Badge>
                      ) : null}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      <span className="font-mono tracking-tight tabular-nums">
                        {formatMinutes(period.creditedMinutes)}
                      </span>{" "}
                      ·{" "}
                      <span className="whitespace-nowrap">
                        {period.workedDays === 1 ? "1 day" : `${period.workedDays} days`}
                      </span>
                    </p>
                  </div>
                  <DownloadLink
                    href={exportUrls.dtr(period.start, period.end)}
                    label="PDF"
                    ariaLabel={`Download the ${label} DTR as PDF`}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <Section
        icon={FileText}
        title="Weekly reports"
        description="Each report with a header: your name, company, week number, dates and hours."
      >
        {written.length === 0 ? (
          <EmptyState
            variant="inline"
            icon={FilePen}
            title="No reports yet"
            action={
              <Button variant="outline" render={<Link href="/reports" />} nativeButton={false}>
                Write one in Reports
              </Button>
            }
          />
        ) : (
          <ul className="divide-y">
            {written.map((week) => (
              <li key={week.weekStart} className="flex items-center gap-2 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                    Week {week.weekNumber}
                    <ReportStatusBadge status={week.status} />
                  </p>
                  <p className="text-xs text-muted-foreground">{formatWeekRange(week.weekStart, week.weekEnd)}</p>
                </div>
                <DownloadLink
                  href={exportUrls.report(week.weekStart, "pdf")}
                  label="PDF"
                  ariaLabel={`Download week ${week.weekNumber} report as PDF`}
                />
                <DownloadLink
                  href={exportUrls.report(week.weekStart, "docx")}
                  label="Word"
                  ariaLabel={`Download week ${week.weekNumber} report as Word`}
                />
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section
        icon={BookOpen}
        title="Full narrative compilation"
        description="A cover page, then every Final or Submitted report in week order, each on a new page."
      >
        {compiled === 0 ? (
          <p className="text-sm text-muted-foreground">
            Mark a report as Final or Submitted to include it here.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-sm">
              <span className="font-medium">{compiled === 1 ? "1 report" : `${compiled} reports`}</span>{" "}
              <span className="text-muted-foreground">
                will be included{written.length > compiled && ` (${written.length - compiled} still in draft)`}.
              </span>
            </p>
            <div className="grid grid-cols-2 gap-2">
              <DownloadLink href={exportUrls.compilation("pdf")} label="PDF" size="lg" ariaLabel="Download the compilation as PDF" />
              <DownloadLink href={exportUrls.compilation("docx")} label="Word" size="lg" ariaLabel="Download the compilation as Word" />
            </div>
          </div>
        )}
      </Section>

      <Section
        icon={DatabaseBackup}
        title="Backup"
        description="Everything in the app (settings, time entries, logs, reports and versions) as one JSON file. Keep a copy somewhere safe."
      >
        <DownloadLink href={exportUrls.backup()} label="Download all data (JSON)" size="lg" className="w-full" />
      </Section>
    </>
  );
}
