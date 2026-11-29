import { CalendarClock, Download, Settings2 } from "lucide-react";
import Link from "next/link";
import { AttentionPanel } from "@/components/dashboard/attention-panel";
import { ClockCard } from "@/components/dashboard/clock-card";
import { HoursCard } from "@/components/dashboard/hours-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatInManila } from "@/lib/dates";
import { getAttentionItems } from "@/server/queries/attention";
import { getHoursSummary } from "@/server/queries/hours";
import { getSettings } from "@/server/queries/settings";
import { getNeedsFixEntries, getOpenEntry } from "@/server/queries/time";

const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default async function DashboardPage() {
  const [settings, openEntry, needsFix, hours, attention] = await Promise.all([
    getSettings(),
    getOpenEntry(),
    getNeedsFixEntries(),
    getHoursSummary(),
    getAttentionItems(),
  ]);
  if (!settings || !hours) return null; // the layout already redirects to /setup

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

      {/* Includes the "Log today" prompt after clock-out (Sprint 4). */}
      <AttentionPanel items={attention} />

      <HoursCard summary={hours} />

      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" render={<Link href="/time" />} nativeButton={false}>
          <CalendarClock />
          This week&apos;s DTR
        </Button>
        <Button variant="outline" render={<Link href="/exports" />} nativeButton={false}>
          <Download />
          Exports
        </Button>
      </div>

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
