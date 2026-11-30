import { TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { LogCalendar } from "@/components/logs/log-calendar";
import { LogForm } from "@/components/logs/log-form";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMinutes, isDateOnlyString, parseDateOnly, toManilaDateString } from "@/lib/dates";
import {
  getCreditedMinutesOn,
  getLogByDate,
  getLogDates,
  getMissingLogDates,
  getToolSuggestions,
} from "@/server/queries/logs";

export const metadata: Metadata = { title: "Logs · OJT Tracker" };

/** `yyyy-MM-dd` → display text; date-only values are midnight UTC, so format in UTC. */
function formatDay(value: string, options: Intl.DateTimeFormatOptions) {
  return parseDateOnly(value).toLocaleDateString("en-PH", { ...options, timeZone: "UTC" });
}

type Props = { searchParams: Promise<{ date?: string }> };

export default async function LogsPage({ searchParams }: Props) {
  const { date: requested } = await searchParams;
  const today = toManilaDateString(new Date());
  const date = requested && isDateOnlyString(requested) && requested <= today ? requested : today;

  const [logDates, missing, log, toolSuggestions, day] = await Promise.all([
    getLogDates(),
    getMissingLogDates(),
    getLogByDate(date),
    getToolSuggestions(),
    getCreditedMinutesOn(date),
  ]);

  return (
    <>
      <PageHeader title="Daily logs" />

      {missing.length > 0 && (
        <Card className="ring-destructive/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <TriangleAlert className="size-4" />
              Missing logs ({missing.length})
            </CardTitle>
            <p className="text-sm text-muted-foreground">You have hours on these days but no log yet.</p>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-wrap gap-1.5">
              {missing.map((d) => (
                <li key={d}>
                  <Link
                    href={`/logs?date=${d}`}
                    scroll={false}
                    aria-current={d === date ? "date" : undefined}
                    className="inline-flex h-8 items-center pointer-coarse:h-11 rounded-lg border px-2.5 text-sm hover:bg-muted aria-[current=date]:border-primary aria-[current=date]:bg-muted"
                  >
                    {formatDay(d, { weekday: "short", month: "short", day: "numeric" })}
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <LogCalendar selected={date} today={today} loggedDates={logDates} missingDates={missing} />

      <section className="flex flex-col gap-4" aria-labelledby="log-day">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 id="log-day" className="text-lg font-semibold">
              {formatDay(date, { weekday: "long", month: "long", day: "numeric" })}
              {date === today && <span className="ml-2 text-sm font-normal text-primary">Today</span>}
            </h2>
            <p className="text-sm text-muted-foreground">
              {day.entryCount > 0 ? (
                <>
                  <span className="font-mono tracking-tight tabular-nums">{formatMinutes(day.creditedMinutes)}</span>{" "}
                  rendered
                </>
              ) : (
                "No time entries this day"
              )}
            </p>
          </div>
          {log ? <Badge variant="secondary">Logged</Badge> : <Badge variant="outline">Not logged</Badge>}
        </div>

        <LogForm
          key={date}
          exists={Boolean(log)}
          toolSuggestions={toolSuggestions}
          initialValues={{
            date,
            tasks: log?.tasks ?? "",
            achievements: log?.achievements ?? "",
            learnings: log?.learnings ?? "",
            challenges: log?.challenges ?? "",
            tools: log?.tools ?? [],
          }}
        />
      </section>
    </>
  );
}
