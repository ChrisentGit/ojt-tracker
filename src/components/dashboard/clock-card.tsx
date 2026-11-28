"use client";

import { Clock, LogIn, LogOut, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { formatInManila, formatMinutes } from "@/lib/dates";
import { DEFAULT_BREAK_MINUTES } from "@/lib/hours/rules";
import { clockIn, clockOut } from "@/server/actions/time";

type Props = {
  /** The OPEN entry's time-in as an ISO string, or null when clocked out. */
  openSince: string | null;
  needsFixCount: number;
};

function formatElapsed(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(totalSeconds / 3600))}:${pad(Math.floor((totalSeconds % 3600) / 60))}:${pad(totalSeconds % 60)}`;
}

/** Ticks every second. Null until mounted so server and client render the same markup. */
function useNow() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export function ClockCard({ openSince, needsFixCount }: Props) {
  const router = useRouter();
  const now = useNow();
  const [isPending, startTransition] = useTransition();
  const [breakMinutes, setBreakMinutes] = useState(String(DEFAULT_BREAK_MINUTES));

  function handleClockIn() {
    startTransition(async () => {
      const result = await clockIn();
      if (!result.ok) toast.error(result.error);
      else toast.success(`Clocked in at ${formatInManila(result.data.timeIn, "h:mm a")}`);
    });
  }

  function handleClockOut() {
    startTransition(async () => {
      const result = await clockOut({ breakMinutes: Number(breakMinutes) });
      if (!result.ok) toast.error(result.error);
      else
        toast.success(`Clocked out · ${formatMinutes(result.data.minutes)}`, {
          description: "Write today's log while it's fresh.",
          action: { label: "Log today", onClick: () => router.push("/logs") },
          duration: 10_000,
        });
    });
  }

  const since = openSince ? new Date(openSince) : null;

  return (
    <>
      {needsFixCount > 0 && (
        <Link
          href="/time"
          className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" />
          <span>
            <span className="font-medium">
              {needsFixCount === 1 ? "1 entry needs" : `${needsFixCount} entries need`} a time-out.
            </span>{" "}
            <span className="text-muted-foreground">
              It was left open overnight and won&apos;t count until fixed. Tap to fix.
            </span>
          </span>
        </Link>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="size-4" />
            {since ? "Clocked in" : "Not clocked in"}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {since ? (
            <>
              <div className="text-center">
                <p className="font-mono text-4xl font-semibold tabular-nums" aria-live="off">
                  {now === null ? "--:--:--" : formatElapsed(now - since.getTime())}
                </p>
                <p className="text-sm text-muted-foreground">
                  since {formatInManila(since, "h:mm a")}
                </p>
              </div>
              <Field>
                <FieldLabel htmlFor="breakMinutes">Break (minutes)</FieldLabel>
                <Input
                  id="breakMinutes"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={720}
                  value={breakMinutes}
                  onChange={(event) => setBreakMinutes(event.target.value)}
                />
              </Field>
              <Button
                size="lg"
                variant="destructive"
                className="h-12 w-full text-base"
                onClick={handleClockOut}
                disabled={isPending}
              >
                <LogOut />
                {isPending ? "Clocking out…" : "Clock out"}
              </Button>
            </>
          ) : (
            <Button
              size="lg"
              className="h-12 w-full text-base"
              onClick={handleClockIn}
              disabled={isPending}
            >
              <LogIn />
              {isPending ? "Clocking in…" : "Clock in"}
            </Button>
          )}
        </CardContent>
      </Card>
    </>
  );
}
