import { CalendarOff, Plus } from "lucide-react";
import type { Metadata } from "next";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { DayOffDialog } from "@/components/time/day-off-dialog";
import { RemoveDayOffButton } from "@/components/time/remove-day-off-button";
import { Button } from "@/components/ui/button";
import { formatDateOnlyLabel, toManilaDateString } from "@/lib/dates";
import { splitDaysOff, type DayOff } from "@/lib/hours/days-off";
import { getDaysOff } from "@/server/queries/days-off";

export const metadata: Metadata = { title: "Holidays & days off · OJT Tracker" };

const LONG: Intl.DateTimeFormatOptions = { weekday: "short", month: "short", day: "numeric", year: "numeric" };
const SHORT: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" };

function DayOffList({ items }: { items: DayOff[] }) {
  return (
    <ul className="divide-y rounded-xl border px-4">
      {items.map((item) => (
        <li key={item.id} className="flex items-center gap-2 py-2">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">{formatDateOnlyLabel(item.date, LONG)}</p>
            <p className="truncate text-sm text-muted-foreground">{item.reason}</p>
          </div>
          <RemoveDayOffButton
            id={item.id}
            label={`${formatDateOnlyLabel(item.date, SHORT)} (${item.reason})`}
          />
        </li>
      ))}
    </ul>
  );
}

export default async function DaysOffPage() {
  const today = toManilaDateString(new Date());
  const { upcoming, past } = splitDaysOff(await getDaysOff(), today);

  const add = (variant: "default" | "outline") => (
    <DayOffDialog
      defaultDate={today}
      trigger={<Button variant={variant} />}
      triggerLabel={
        <>
          <Plus />
          Add
        </>
      }
    />
  );

  return (
    <>
      <PageHeader
        back={{ href: "/time", label: "Time" }}
        title="Holidays & days off"
        description="Days with no work: holidays, suspensions or your leave. They don't count as work days, so your projected finish moves to match."
        action={upcoming.length + past.length > 0 && add("outline")}
      />

      {upcoming.length + past.length === 0 ? (
        <EmptyState
          icon={CalendarOff}
          title="No holidays or days off yet"
          description="Add holidays your company observes, or a day there's no work."
          action={add("default")}
        />
      ) : (
        <>
          <section className="flex flex-col gap-2" aria-labelledby="upcoming-days-off">
            <h2 id="upcoming-days-off" className="text-sm font-medium text-muted-foreground">
              Coming up
            </h2>
            {upcoming.length > 0 ? (
              <DayOffList items={upcoming} />
            ) : (
              <p className="rounded-xl border px-4 py-3 text-sm text-muted-foreground">
                Nothing coming up.
              </p>
            )}
          </section>

          {past.length > 0 && (
            <details className="group flex flex-col gap-2">
              <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium text-muted-foreground">
                Past ({past.length})
              </summary>
              <DayOffList items={past} />
            </details>
          )}
        </>
      )}
    </>
  );
}
