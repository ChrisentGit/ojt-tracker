/**
 * Rule 11: days with time entries but no daily log are "missing".
 * - Any entry counts, including NEEDS_FIX ones (I was at work that day).
 * - Today only counts once I'm clocked out (no OPEN entry today).
 * - Future dates never count.
 * Returns dates (`yyyy-MM-dd`), newest first.
 */
export function findMissingLogDates(input: {
  entries: readonly { date: string; status: string }[];
  logDates: Iterable<string>;
  today: string;
}): string[] {
  const logged = new Set(input.logDates);
  const { today } = input;
  const clockedInToday = input.entries.some((e) => e.date === today && e.status === "OPEN");

  const missing = new Set<string>();
  for (const { date } of input.entries) {
    if (logged.has(date) || date > today) continue;
    if (date === today && clockedInToday) continue;
    missing.add(date);
  }
  return [...missing].sort().reverse();
}
