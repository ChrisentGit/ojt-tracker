import { parseDateOnly } from "@/lib/dates";

export type LogForReport = {
  date: string;
  tasks: string;
  achievements: string | null;
  learnings: string | null;
  challenges: string | null;
  tools: string[];
};

export type CompiledDay = LogForReport & {
  /** "Monday" … "Sunday". */
  weekday: string;
  creditedMinutes: number;
};

/**
 * One entry per logged day of the week, oldest first, with that day's credited minutes.
 * Only the selected week's logs are ever sent to the AI (PLAN.md §10).
 */
export function compileWeekLogs(input: {
  logs: readonly LogForReport[];
  creditedByDate: ReadonlyMap<string, number>;
  weekStart: string;
  weekEnd: string;
}): CompiledDay[] {
  return input.logs
    .filter((log) => log.date >= input.weekStart && log.date <= input.weekEnd)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((log) => ({
      ...log,
      weekday: parseDateOnly(log.date).toLocaleDateString("en-US", {
        weekday: "long",
        timeZone: "UTC",
      }),
      creditedMinutes: input.creditedByDate.get(log.date) ?? 0,
    }));
}
