import { CalendarClock } from "lucide-react";
import type { Metadata } from "next";
import { DownloadLink, exportUrls } from "@/components/exports/download-link";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { DtrMarks } from "@/components/time/dtr-marks";
import { Badge } from "@/components/ui/badge";
import { formatDateOnlyLabel, formatInManila, formatMinutes } from "@/lib/dates";
import { formatDtrPeriod } from "@/lib/reports/dtr-periods";
import { formatWeekRange } from "@/lib/reports/weeks";
import { cn } from "@/lib/utils";
import { getDtrPeriods } from "@/server/queries/dtr";
import { getOjtRange } from "@/server/queries/reports";

export const metadata: Metadata = { title: "DTR sheets · OJT Tracker" };

export default async function DtrPage() {
  const [data, ojt] = await Promise.all([getDtrPeriods(), getOjtRange()]);
  if (!data || !ojt) return null; // the layout already redirects to /setup
  const periods = [...data.periods].reverse(); // newest first

  return (
    <>
      <PageHeader
        back={{ href: "/time", label: "Time" }}
        title="DTR sheets"
        description={`${data.type === "MONTHLY" ? "One sheet per month" : "One sheet per half-month"}. Download, print, then tick each one once your supervisor signs it.`}
      />

      {periods.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No DTR sheets yet"
          description={`Your OJT starts on ${formatDateOnlyLabel(ojt.range.ojtStartDate, { dateStyle: "long" })}. DTR periods show up here once it starts.`}
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {periods.map((period) => {
            const label = formatDtrPeriod(period);
            return (
              <li
                key={period.start}
                className={cn(
                  "flex flex-col gap-3 rounded-xl border px-4 py-3",
                  period.needsSignature && "border-destructive/40",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="font-medium">{label}</h2>
                    <p className="text-sm text-muted-foreground">
                      {data.type === "MONTHLY" && `${formatWeekRange(period.start, period.end)} · `}
                      <span className="font-mono tracking-tight tabular-nums">
                        {formatMinutes(period.creditedMinutes)}
                      </span>{" "}
                      ·{" "}
                      <span className="whitespace-nowrap">
                        {period.workedDays === 1 ? "1 day" : `${period.workedDays} days`}
                      </span>
                    </p>
                  </div>
                  {period.signedAt ? (
                    <Badge>Signed</Badge>
                  ) : period.needsSignature ? (
                    <Badge variant="destructive">Needs signature</Badge>
                  ) : !period.isPast ? (
                    <Badge variant="outline">In progress</Badge>
                  ) : null}
                </div>
                <DtrMarks
                  start={period.start}
                  end={period.end}
                  label={label}
                  printed={period.printedAt !== null}
                  signed={period.signedAt !== null}
                />
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-muted-foreground">
                    {period.signedAt ? `Signed ${formatInManila(period.signedAt, "MMM d, yyyy")}` : ""}
                  </p>
                  <DownloadLink
                    href={exportUrls.dtr(period.start, period.end)}
                    label="Download PDF"
                    ariaLabel={`Download the ${label} DTR as PDF`}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
