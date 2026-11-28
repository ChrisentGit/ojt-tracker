import { CalendarClock, NotebookPen, Settings2 } from "lucide-react";
import Link from "next/link";
import { ClockCard } from "@/components/dashboard/clock-card";
import { HoursCard } from "@/components/dashboard/hours-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatInManila, toManilaDateString } from "@/lib/dates";
import { getHoursSummary } from "@/server/queries/hours";
import { getMissingLogDates } from "@/server/queries/logs";
import { getSettings } from "@/server/queries/settings";
import { getNeedsFixEntries, getOpenEntry } from "@/server/queries/time";

const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default async function DashboardPage() {
  const [settings, openEntry, needsFix, hours, missingLogs] = await Promise.all([
    getSettings(),
    getOpenEntry(),
    getNeedsFixEntries(),
    getHoursSummary(),
    getMissingLogDates(),
  ]);
  if (!settings || !hours) return null; // the layout already redirects to /setup
  const todayNeedsLog = missingLogs.includes(toManilaDateString(new Date()));

  const now = formatInManila(new Date(), "EEE, MMM d, yyyy · h:mm a");
  // @db.Date values are midnight UTC; format them in UTC so the calendar date doesn't shift.
  const formatDate = (date: Date) =>
    date.toLocaleDateString("en-PH", { dateStyle: "medium", timeZone: "UTC" });

  const rows = [
    { label: "Start date", value: formatDate(settings.ojtStartDate) },
    {
      label: "Expected end",
      value: settings.expectedEndDate ? formatDate(settings.expectedEndDate) : "Not set",
    },
    { label: "Required hours", value: `${settings.requiredHours} h` },
    { label: "Work days", value: settings.workDays.map((d) => WEEKDAY_LABELS[d - 1]).join(", ") },
    { label: "Company", value: settings.companyName ?? "Not set" },
  ];

  return (
    <>
      <p className="text-sm text-muted-foreground">Manila time: {now}</p>

      <ClockCard
        openSince={openEntry ? openEntry.timeIn.toISOString() : null}
        needsFixCount={needsFix.length}
      />

      {todayNeedsLog && (
        <Link
          href="/logs"
          className="flex items-center gap-3 rounded-xl border border-primary/30 bg-primary/5 p-3 text-sm"
        >
          <NotebookPen className="size-4 shrink-0 text-primary" />
          <span>
            <span className="font-medium">Log today.</span>{" "}
            <span className="text-muted-foreground">You have hours today but no daily log yet.</span>
          </span>
        </Link>
      )}

      <HoursCard summary={hours} />

      <Button variant="outline" render={<Link href="/time" />} nativeButton={false}>
        <CalendarClock />
        View this week&apos;s DTR
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>Your OJT</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            {rows.map((row) => (
              <div key={row.label} className="contents">
                <dt className="text-muted-foreground">{row.label}</dt>
                <dd className="text-right font-medium">{row.value}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>

      <Button variant="outline" render={<Link href="/setup" />} nativeButton={false}>
        <Settings2 />
        Edit setup
      </Button>
    </>
  );
}
