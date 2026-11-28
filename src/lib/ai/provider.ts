import { parseReportJson, type ParseResult } from "./parse";

/**
 * An API provider for one-tap generation (PLAN.md §4 Modes, "later, optional").
 * None is configured yet; copy-paste mode doesn't need one. To add one later (e.g. Gemini),
 * implement this interface in its own file and return it from `getConfiguredProvider()`.
 */
export interface ReportProvider {
  readonly name: string;
  readonly model: string;
  /** Returns the model's raw text answer. */
  complete(prompt: { system: string; user: string }): Promise<string>;
}

/** The provider chosen by `AI_PROVIDER`, or null when only copy-paste mode is available. */
export function getConfiguredProvider(): ReportProvider | null {
  return null;
}

/**
 * Generates a report with an API provider. Server-only (the key never reaches the client).
 * Invalid JSON is retried once, then a friendly error is returned.
 */
export async function generateWeeklyReport(
  prompt: { system: string; user: string },
  provider: ReportProvider,
): Promise<ParseResult> {
  let last: ParseResult = { ok: false, error: "No answer from the AI." };
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      last = parseReportJson(await provider.complete(prompt));
    } catch {
      return { ok: false, error: "The AI service didn't respond. Please try again later." };
    }
    if (last.ok) return last;
  }
  return last;
}
