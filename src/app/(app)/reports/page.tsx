import { ChevronRight, Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ReportDeadlineBadge, ReportStatusBadge } from "@/components/reports/status-badge";
import { Button } from "@/components/ui/button";
import { formatDateOnlyLabel, parseDateOnly } from "@/lib/dates";
import { formatWeekRange } from "@/lib/reports/weeks";
import { cn } from "@/lib/utils";
import { getReportWeeks } from "@/server/queries/reports";

export const metadata: Metadata = { title: "Reports · OJT Tracker" };

export default async function ReportsPage() {
  const data = await getReportWeeks();
  if (!data) return null; // the layout already redirects to /setup

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-semibold tracking-tight">Weekly reports</h1>
        <Button variant="outline" size="sm" render={<Link href="/exports" />} nativeButton={false}>
          <Download />
          Exports
        </Button>
      </div>

      {data.weeks.length === 0 ? (
        <p className="rounded-xl border p-4 text-sm text-muted-foreground">
          Your OJT starts on{" "}
          {parseDateOnly(data.startDate).toLocaleDateString("en-PH", { dateStyle: "long", timeZone: "UTC" })}.
          Weeks show up here once it starts.
        </p>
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
