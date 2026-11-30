import { ChevronRight, Download, FileText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ReportDeadlineBadge, ReportStatusBadge } from "@/components/reports/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { formatDateOnlyLabel } from "@/lib/dates";
import { formatWeekRange } from "@/lib/reports/weeks";
import { cn } from "@/lib/utils";
import { getReportWeeks } from "@/server/queries/reports";

export const metadata: Metadata = { title: "Reports · OJT Tracker" };

export default async function ReportsPage() {
  const data = await getReportWeeks();
  if (!data) return null; // the layout already redirects to /setup

  return (
    <>
      <PageHeader
        title="Weekly reports"
        action={
          <Button variant="outline" size="sm" render={<Link href="/exports" />} nativeButton={false}>
            <Download />
            Exports
          </Button>
        }
      />

      {data.weeks.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No weeks yet"
          description={`Your OJT starts on ${formatDateOnlyLabel(data.startDate, { dateStyle: "long" })}. Weeks show up here once it starts.`}
        />
      ) : (
        <ul className="flex flex-col gap-2">
          {data.weeks.map((week) => (
            <li key={week.weekStart}>
              <Link
                href={`/reports/${week.weekStart}`}
                className="flex items-center gap-3 rounded-xl border px-4 py-3 hover:bg-muted/50"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-medium">Week {week.weekNumber}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatWeekRange(week.weekStart, week.weekEnd)} ·{" "}
                    {week.logCount === 1 ? "1 log" : `${week.logCount} logs`}
                  </p>
                  {week.deadline !== "submitted" && (
                    <p
                      className={cn(
                        "text-xs text-muted-foreground",
                        week.deadline === "overdue" && "text-destructive",
                      )}
                    >
                      {week.deadline === "overdue" ? "Was due" : "Due"} {formatDateOnlyLabel(week.dueDate)}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <ReportStatusBadge status={week.status} />
                  <ReportDeadlineBadge deadline={week.deadline} />
                </div>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
