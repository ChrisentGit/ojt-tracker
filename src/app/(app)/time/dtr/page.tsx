import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { DownloadLink, exportUrls } from "@/components/exports/download-link";
import { DtrMarks } from "@/components/time/dtr-marks";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Back to time"
          render={<Link href="/time" />}
          nativeButton={false}
        >
          <ChevronLeft />
        </Button>
        <div>
          <h1 className="text-xl font-semibold tracking-tight">DTR sheets</h1>
          <p className="text-sm text-muted-foreground">
            {data.type === "MONTHLY" ? "One sheet per month" : "One sheet per half-month"}. Download,
            print, then tick each one once your supervisor signs it.
          </p>
        </div>
      </div>

      {periods.length === 0 ? (
        <p className="rounded-xl border p-4 text-sm text-muted-foreground">
          Your OJT starts on{" "}
          {formatDateOnlyLabel(ojt.range.ojtStartDate, { dateStyle: "long" })}. DTR periods show up
          here once it starts.
        </p>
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
                      {formatMinutes(period.creditedMinutes)} ·{" "}
                      {period.workedDays === 1 ? "1 day" : `${period.workedDays} days`}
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
