"use client";

import { format } from "date-fns";
import { useRouter } from "next/navigation";
import { Calendar } from "@/components/ui/calendar";

/** react-day-picker works with local Dates; convert `yyyy-MM-dd` without any time-zone shift. */
function toLocalDate(value: string) {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
}

type Props = {
  selected: string;
  today: string;
  loggedDates: string[];
  missingDates: string[];
};

export function LogCalendar({ selected, today, loggedDates, missingDates }: Props) {
  const router = useRouter();

  return (
    <div className="flex flex-col items-center gap-2">
      <Calendar
        mode="single"
        required
        selected={toLocalDate(selected)}
        defaultMonth={toLocalDate(selected)}
        onSelect={(date) => {
          if (date) router.push(`/logs?date=${format(date, "yyyy-MM-dd")}`, { scroll: false });
        }}
        disabled={{ after: toLocalDate(today) }}
        modifiers={{
          logged: loggedDates.map(toLocalDate),
          missing: missingDates.map(toLocalDate),
        }}
        // Solid vs dashed underline, so logged/missing don't rely on color alone.
        modifiersClassNames={{
          logged: "[&_button]:underline [&_button]:decoration-primary [&_button]:decoration-2 [&_button]:underline-offset-4",
          missing:
            "[&_button]:underline [&_button]:decoration-destructive [&_button]:decoration-dashed [&_button]:decoration-2 [&_button]:underline-offset-4",
        }}
        className="rounded-xl border [--cell-size:--spacing(10)]"
      />
      <p className="flex gap-4 text-xs text-muted-foreground">
        <span>
          <span className="underline decoration-primary decoration-2 underline-offset-4">12</span> logged
        </span>
        <span>
          <span className="underline decoration-destructive decoration-dashed decoration-2 underline-offset-4">
            12
          </span>{" "}
          missing log
        </span>
      </p>
    </div>
  );
}
