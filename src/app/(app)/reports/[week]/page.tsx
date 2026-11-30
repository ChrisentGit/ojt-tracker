import type { JSONContent } from "@tiptap/react";
import { NotebookPen, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DownloadLink, exportUrls } from "@/components/exports/download-link";
import { ReportEditor } from "@/components/reports/report-editor";
import { ReportGenerator } from "@/components/reports/report-generator";
import { ReportStatusBadge } from "@/components/reports/status-badge";
import { VersionHistory, type VersionRow } from "@/components/reports/version-history";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatInManila, formatMinutes, parseDateOnly } from "@/lib/dates";
import { formatWeekRange } from "@/lib/reports/weeks";
import { getReportPageData } from "@/server/queries/reports";

export const metadata: Metadata = { title: "Weekly report · OJT Tracker" };

function versionLabel(source: string, options: unknown): string {
  if (source === "AI_PASTE") return "AI answer (pasted)";
  if (source === "AI") return "AI answer";
  const restored = (options as { restoredFromDate?: string } | null)?.restoredFromDate;
  return restored
    ? `Restored version from ${formatInManila(new Date(restored), "MMM d, h:mm a")}`
    : "Saved edit";
}

type Props = { params: Promise<{ week: string }> };

export default async function ReportWeekPage({ params }: Props) {
  const { week: weekStart } = await params;
  const data = await getReportPageData(weekStart);
  if (!data) notFound();

  const { week, days, missingInWeek, templates, defaultTemplateId, context, report } = data;
  const range = formatWeekRange(week.weekStart, week.weekEnd);
  const totalMinutes = days.reduce((sum, d) => sum + d.creditedMinutes, 0);

  const versions: VersionRow[] =
    report?.versions.map((v) => ({
      id: v.id,
      when: formatInManila(v.createdAt, "MMM d, yyyy · h:mm a"),
      label: versionLabel(v.source, v.options),
    })) ?? [];

  return (
    <>
      <PageHeader
        back={{ href: "/reports", label: "All weeks" }}
        title={`Week ${week.weekNumber}`}
        description={range}
        action={<ReportStatusBadge status={report?.status ?? "NOT_STARTED"} />}
      />

      <Card>
        <CardHeader>
          <CardTitle>Logs this week</CardTitle>
          <CardDescription>
            {days.length === 1 ? "1 day logged" : `${days.length} days logged`} ·{" "}
            <span className="font-mono tracking-tight tabular-nums">{formatMinutes(totalMinutes)}</span> rendered
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {missingInWeek.length > 0 && (
            <p className="flex gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive" role="status">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              <span>
                {missingInWeek.length === 1 ? "1 day has" : `${missingInWeek.length} days have`} hours but no log:{" "}
                {missingInWeek.map((d, i) => (
                  <span key={d}>
                    {i > 0 && ", "}
                    <Link href={`/logs?date=${d}`} className="underline underline-offset-2">
                      {parseDateOnly(d).toLocaleDateString("en-PH", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })}
                    </Link>
                  </span>
                ))}
                . The AI can only write about what you logged.
              </span>
            </p>
          )}
          {days.length === 0 ? (
            <EmptyState
              variant="inline"
              icon={NotebookPen}
              title="No logs this week yet"
              description="The report is written from your daily logs, so add those first."
              action={
                <Button variant="outline" render={<Link href={`/logs?date=${week.weekStart}`} />} nativeButton={false}>
                  <NotebookPen />
                  Add a log
                </Button>
              }
            />
          ) : (
            <ul className="divide-y">
              {days.map((day) => (
                <li key={day.date} className="py-2">
                  <details>
                    <summary className="flex cursor-pointer items-baseline justify-between gap-2 text-sm">
                      <span className="font-medium">{day.weekday}</span>
                      <span className="font-mono tracking-tight text-muted-foreground tabular-nums">
                        {formatMinutes(day.creditedMinutes)}
                      </span>
                    </summary>
                    <div className="mt-2 space-y-1 text-sm whitespace-pre-line text-muted-foreground">
                      <p>{day.tasks}</p>
                      {day.tools.length > 0 && <p className="text-xs">Tools: {day.tools.join(", ")}</p>}
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {days.length > 0 && defaultTemplateId && (
        <Card>
          <CardHeader>
            <CardTitle>{report ? "Write it again with AI" : "Write it with AI"}</CardTitle>
            <CardDescription>Free copy-paste mode: no API key needed.</CardDescription>
          </CardHeader>
          <CardContent>
            <ReportGenerator
              week={week}
              days={days}
              context={context}
              templates={templates}
              defaultTemplateId={defaultTemplateId}
              hasReport={Boolean(report)}
              isSubmitted={report?.status === "SUBMITTED"}
            />
          </CardContent>
        </Card>
      )}
      {days.length > 0 && !defaultTemplateId && (
        <p className="rounded-xl border p-4 text-sm text-muted-foreground">
          No report templates found. Run <code>npm run db:seed</code> to add the default templates.
        </p>
      )}

      {report && (
        <Card>
          <CardHeader>
            <CardTitle>Report</CardTitle>
            <CardDescription>Edit freely. Each save keeps the earlier text as a version.</CardDescription>
          </CardHeader>
          <CardContent>
            <ReportEditor
              // Remount when a new version arrives (paste or restore) so the editor shows it.
              key={versions[0]?.id ?? report.id}
              weekStart={week.weekStart}
              title={report.title}
              content={report.content as JSONContent}
              status={report.status}
              submittedAt={report.submittedAt ? formatInManila(report.submittedAt, "MMM d, yyyy") : null}
            />
          </CardContent>
        </Card>
      )}

      {report && (
        <div className="flex flex-col gap-2 rounded-xl border p-4">
          <p className="text-sm font-medium">Download this report</p>
          <p className="text-xs text-muted-foreground">
            Uses the last saved version. Save your edits first. Paper size is set in{" "}
            <Link href="/exports" className="text-primary underline-offset-4 hover:underline">
              Exports
            </Link>
            .
          </p>
          <div className="grid grid-cols-2 gap-2">
            <DownloadLink href={exportUrls.report(week.weekStart, "pdf")} label="PDF" size="lg" />
            <DownloadLink href={exportUrls.report(week.weekStart, "docx")} label="Word" size="lg" />
          </div>
        </div>
      )}

      {versions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Version history</CardTitle>
          </CardHeader>
          <CardContent>
            <VersionHistory versions={versions} />
          </CardContent>
        </Card>
      )}
    </>
  );
}
