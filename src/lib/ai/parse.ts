import { reportJsonSchema, type ReportJson } from "./schema";

export type ParseResult = { ok: true; data: ReportJson } | { ok: false; error: string };

/**
 * Finds the JSON object inside a pasted answer: prefers a ```json fenced block, otherwise
 * takes everything from the first "{" to the last "}". Returns null if there's no object.
 */
export function extractJsonText(text: string): string | null {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(text);
  const candidate = fenced && fenced[1].includes("{") ? fenced[1] : text;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  return candidate.slice(start, end + 1);
}

/** Chat apps sometimes add trailing commas or smart quotes around keys; fix only those. */
function repairCommonMistakes(json: string): string {
  return json
    .replace(/,\s*([}\]])/g, "$1")
    .replace(/[“”]/g, '"');
}

function describeIssues(issues: { path: PropertyKey[]; message: string }[]): string {
  return issues
    .slice(0, 3)
    .map((issue) => {
      const path = issue.path.map((p) => (typeof p === "number" ? `[${p}]` : `.${String(p)}`)).join("");
      return path ? `${path.replace(/^\./, "")}: ${issue.message}` : issue.message;
    })
    .join("; ");
}

/**
 * Turns a pasted AI answer into a validated report (PLAN.md §4 Modes). Never throws;
 * returns a message I can act on (ask the AI to fix it, then paste again).
 */
export function parseReportJson(text: string): ParseResult {
  if (!text.trim()) return { ok: false, error: "Paste the AI's answer first." };

  const jsonText = extractJsonText(text);
  if (!jsonText) {
    return {
      ok: false,
      error: "Couldn't find JSON in that answer. Ask the AI to reply with only the JSON object, then paste again.",
    };
  }

  let raw: unknown;
  try {
    raw = JSON.parse(jsonText);
  } catch {
    try {
      // Smart quotes would also break apostrophes inside text, so only try this as a fallback.
      raw = JSON.parse(repairCommonMistakes(jsonText));
    } catch {
      return {
        ok: false,
        error: "The JSON in that answer is broken. Ask the AI to return valid JSON only, then paste again.",
      };
    }
  }

  const parsed = reportJsonSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: `The answer doesn't match the report format (${describeIssues(parsed.error.issues)}). Ask the AI to follow the JSON schema, then paste again.`,
    };
  }
  return { ok: true, data: parsed.data };
}
