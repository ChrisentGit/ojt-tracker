import { CalendarOff, ChevronLeft, ChevronRight, Pencil, Plus, Signature, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { DeleteEntryButton } from "@/components/time/delete-entry-button";
import { PageHeader } from "@/components/shared/page-header";
import { EntryFormDialog } from "@/components/time/entry-form-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { TimeEntry } from "@/generated/prisma/client";
import {
  addDaysToDateString,
  formatDateOnly,
  formatInManila,
  formatMinutes,
  isDateOnlyString,
  parseDateOnly,
  toManilaDateString,
  weekStartOf,
} from "@/lib/dates";
import { dailyTotals, sumCredited } from "@/lib/hours/compute";
import { dayKind } from "@/lib/hours/days-off";
import { DEFAULT_BREAK_MINUTES } from "@/lib/hours/rules";
import { cn } from "@/lib/utils";
import { getDaysOffBetween } from "@/server/queries/days-off";
import { getSettings } from "@/server/queries/settings";
import { getNeedsFixEntries, getWeekEntries } from "@/server/queries/time";

export const metadata: Metadata = { title: "Time · OJT Tracker" };

/** Formats a `yyyy-MM-dd` date; @db.Date values are midnight UTC, so format in UTC. */
function formatDay(value: string, options: Intl.DateTimeFormatOptions) {
  return parseDateOnly(value).toLocaleDateString("en-PH", { ...options, timeZone: "UTC" });
}

function toFormValues(entry: TimeEntry) {
  return {
    id: entry.id,
    date: formatDateOnly(entry.date),
    timeIn: formatInManila(entry.timeIn, "HH:mm"),
    timeOut: entry.timeOut ? formatInManila(entry.timeOut, "HH:mm") : "",
    breakMinutes: entry.timeOut ? entry.breakMinutes : DEFAULT_BREAK_MINUTES,
    note: entry.note ?? "",
  };
}

function timeRange(entry: TimeEntry) {
  const start = formatInManila(entry.timeIn, "h:mm a");
  if (!entry.timeOut) return `${start} – …`;
  const nextDay = toManilaDateString(entry.timeOut) !== formatDateOnly(entry.date);
  return `${start} – ${formatInManila(entry.timeOut, "h:mm a")}${nextDay ? " (+1)" : ""}`;
}

function EntryRow({ entry, showDate = false }: { entry: TimeEntry; showDate?: boolean }) {
  const date = formatDateOnly(entry.date);
  const summary = `${formatDay(date, { dateStyle: "medium" })}, ${timeRange(entry)}`;

  return (
    <li className="flex items-start gap-2 py-2">
      <div className="min-w-0 flex-1 space-y-1">
        {showDate && (
          <p className="text-xs text-muted-foreground">
            {formatDay(date, { weekday: "short", month: "short", day: "numeric" })}
          </p>
        )}
        <p className="font-mono text-sm font-medium tracking-tight tabular-nums">{timeRange(entry)}</p>
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          {entry.status === "CLOSED" && entry.minutes !== null && (
            <span className="font-mono font-medium text-foreground tabular-nums">{formatMinutes(entry.minutes)}</span>
          )}
          {entry.timeOut && entry.breakMinutes > 0 && <span>· {entry.breakMinutes}m break</span>}
          {entry.status === "OPEN" && <Badge>Clocked in</Badge>}
          {entry.status === "NEEDS_FIX" && <Badge variant="destructive">Needs fix</Badge>}
          {entry.source === "MANUAL" && <Badge variant="outline">Manual</Badge>}
        </div>
        {entry.note && <p className="text-xs text-muted-foreground">{entry.note}</p>}
      </div>
      <div className="flex shrink-0 items-center">
        {entry.status !== "OPEN" && (
          <EntryFormDialog
            mode={entry.status === "NEEDS_FIX" ? "fix" : "edit"}
            values={toFormValues(entry)}
            trigger={<Button variant="ghost" size="icon-sm" aria-label={`Edit ${summary}`} />}
            triggerLabel={<Pencil />}
          />
        )}
        <DeleteEntryButton id={entry.id} summary={summary} />
      </div>
    </li>
  );
}

type Props = { searchParams: Promise<{ week?: string }> };

export default async function TimePage({ searchParams }: Props) {
  const { week } = await searchParams;
  const today = toManilaDateString(new Date());
  const weekStart = weekStartOf(week && isDateOnlyString(week) ? week : today);
  const weekEnd = addDaysToDateString(weekStart, 6);
  const isCurrentWeek = weekStart === weekStartOf(today);

  const [settings, entries, needsFix, daysOff] = await Promise.all([
    getSettings(),
    getWeekEntries(weekStart),
    getNeedsFixEntries(),
    getDaysOffBetween(weekStart, weekEnd),
  ]);
  const workDays = settings?.workDays ?? [1, 2, 3, 4, 5];
  const totals = dailyTotals(
    entries.map((e) => ({ date: formatDateOnly(e.date), status: e.status, minutes: e.minutes })),
    {
      maxDailyMinutes: settings?.maxDailyMinutes ?? 480,
      countOvertime: settings?.countOvertime ?? false,
    },
  );

  const days = Array.from({ length: 7 }, (_, i) => {
    const date = addDaysToDateString(weekStart, i);
    return {
      date,
      entries: entries.filter((e) => formatDateOnly(e.date) === date),
      total: totals.get(date),
      kind: dayKind(date, { workDays, daysOff }),
    };
  });
  const weekMinutes = sumCredited(totals.values());

  const weekLabel = `${formatDay(weekStart, { month: "short", day: "numeric" })} – ${formatDay(weekEnd, { month: "short", day: "numeric", year: "numeric" })}`;

  return (
    <>
      <PageHeader
        title="Time"
        action={
          <EntryFormDialog
            mode="create"
            values={{
              date: today,
              timeIn: "08:00",
              timeOut: "17:00",
              breakMinutes: DEFAULT_BREAK_MINUTES,
              note: "",
            }}
            trigger={<Button variant="outline" />}
            triggerLabel={
              <>
                <Plus />
                Manual entry
              </>
            }
          />
        }
      />

      {needsFix.length > 0 && (
        <Card className="ring-destructive/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <TriangleAlert className="size-4" />
              Needs a time-out
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Left open overnight. These don&apos;t count until you set when you left.
            </p>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {needsFix.map((entry) => (
                <EntryRow key={entry.id} entry={entry} showDate />
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" render={<Link href="/time/dtr" />} nativeButton={false}>
          <Signature />
          DTR sheets
        </Button>
        <Button variant="outline" render={<Link href="/time/days-off" />} nativeButton={false}>
          <CalendarOff />
          Days off
        </Button>
      </div>

      <div className="flex items-center justify-between gap-2">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Previous week"
          render={<Link href={`/time?week=${addDaysToDateString(weekStart, -7)}`} />}
          nativeButton={false}
        >
          <ChevronLeft />
        </Button>
        <div className="text-center">
          <p className="text-sm font-medium">{weekLabel}</p>
          {isCurrentWeek ? (
            <p className="text-xs text-muted-foreground">This week</p>
          ) : (
            <Link href="/time" className="text-xs text-primary underline-offset-4 hover:underline">
              Back to this week
            </Link>
          )}
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Next week"
          render={<Link href={`/time?week=${addDaysToDateString(weekStart, 7)}`} />}
          nativeButton={false}
        >
          <ChevronRight />
        </Button>
      </div>

      <div className="flex items-baseline justify-between rounded-xl bg-muted/50 px-4 py-3">
        <span className="text-sm text-muted-foreground">Week total</span>
        <span className="font-mono text-lg font-semibold tracking-tight tabular-nums">{formatMinutes(weekMinutes)}</span>
      </div>

      <ol className="flex flex-col gap-3">
        {days.map((day) => (
          <li
            key={day.date}
            className={cn(
              "rounded-xl border px-4 py-3",
              day.kind.kind !== "work" && day.entries.length === 0 && "opacity-60",
              day.date === today && "border-primary/50",
            )}
          >
            <div className="flex items-baseline justify-between">
              <h2 className="text-sm font-medium">
                {formatDay(day.date, { weekday: "short", month: "short", day: "numeric" })}
                {day.date === today && <span className="ml-2 text-xs text-primary">Today</span>}
              </h2>
              {day.entries.length > 0 ? (
                <span className="font-mono text-sm tracking-tight text-muted-foreground tabular-nums">
                  {formatMinutes(day.total?.creditedMinutes ?? 0)}
                </span>
              ) : (
                <span className="text-sm text-muted-foreground">
                  {day.kind.kind === "work" ? "No entries" : day.kind.kind === "rest" ? "Rest day" : "Day off"}
                </span>
              )}
            </div>
            {day.kind.kind === "off" && (
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                <CalendarOff className="size-3.5 shrink-0" />
                <span className="truncate">{day.kind.reason}</span>
              </p>
            )}
            {day.total && day.total.overtimeMinutes > 0 && (
              <p className="text-right text-xs text-muted-foreground">
                +{formatMinutes(day.total.overtimeMinutes)} over the daily cap (not counted)
              </p>
            )}
            {day.entries.length > 0 && (
              <ul className="divide-y">
                {day.entries.map((entry) => (
                  <EntryRow key={entry.id} entry={entry} />
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
    </>
  );
}
