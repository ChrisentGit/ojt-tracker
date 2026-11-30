import { PartyPopper } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMinutes, parseDateOnly } from "@/lib/dates";
import type { HoursSummary } from "@/lib/hours/summary";
import { cn } from "@/lib/utils";

/** `yyyy-MM-dd` → "Tue, May 18, 2027" (UTC, because date-only values are midnight UTC). */
function formatDay(value: string) {
  return parseDateOnly(value).toLocaleDateString("en-PH", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** `mono` is for durations (they line up as numbers); dates read better in the text face. */
function Stat({ label, value, hint, mono = false }: { label: string; value: string; hint?: string; mono?: boolean }) {
  return (
    <div className="space-y-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn("text-base font-semibold tabular-nums", mono && "font-mono tracking-tight")}>{value}</dd>
      {hint && <dd className="text-xs text-muted-foreground">{hint}</dd>}
    </div>
  );
}

export function HoursCard({ summary }: { summary: HoursSummary }) {
  const { projection } = summary;

  let finish: { value: string; hint: string };
  if (projection.done) {
    finish = { value: "Done", hint: "Required hours complete" };
  } else if (!projection.finishDate) {
    finish = { value: "—", hint: "Check your work days in setup" };
  } else {
    const { average, workDaysLeft } = projection;
    const basis =
      average.basis === "history"
        ? `your last ${average.daysUsed} work day${average.daysUsed === 1 ? "" : "s"}`
        : "your normal day (no history yet)";
    finish = {
      value: formatDay(projection.finishDate),
      hint: `${workDaysLeft} work day${workDaysLeft === 1 ? "" : "s"} at ${formatMinutes(average.minutesPerDay)}/day, based on ${basis}`,
    };
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Hours</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-mono text-5xl leading-none font-semibold tracking-tighter tabular-nums">
              {summary.percent}
              <span className="text-2xl text-muted-foreground">%</span>
            </p>
            <p className="text-right text-sm text-muted-foreground">
              <span className="font-mono font-medium text-foreground tabular-nums">
                {formatMinutes(summary.renderedMinutes)}
              </span>{" "}
              of <span className="font-mono tabular-nums">{formatMinutes(summary.requiredMinutes)}</span>
            </p>
          </div>
          {/* Meter: the track is a lighter step of the fill's hue. */}
          <div
            role="progressbar"
            aria-label="Required hours rendered"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={summary.percent}
            aria-valuetext={`${summary.percent}%, ${formatMinutes(summary.renderedMinutes)} of ${formatMinutes(summary.requiredMinutes)}`}
            className="mt-4 h-3 overflow-hidden rounded-full bg-primary/15"
          >
            <div
              className="h-full rounded-full bg-primary transition-[width]"
              style={{ width: `${summary.percent}%` }}
            />
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
          <Stat label="Remaining" value={formatMinutes(summary.remainingMinutes)} mono />
          <Stat label="This week" value={formatMinutes(summary.weekMinutes)} mono />
          <div className="col-span-2">
            <Stat label="Projected finish" value={finish.value} hint={finish.hint} />
          </div>
        </dl>

        {projection.done && (
          <p className="flex items-center gap-2 text-sm font-medium">
            <PartyPopper className="size-4" />
            You&apos;ve rendered all required hours.
          </p>
        )}
        {summary.uncountedOvertimeMinutes > 0 && (
          <p className="text-xs text-muted-foreground">
            {formatMinutes(summary.uncountedOvertimeMinutes)} past your daily cap isn&apos;t counted
            (overtime is off in setup).
          </p>
        )}
      </CardContent>
    </Card>
  );
}
