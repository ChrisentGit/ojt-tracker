import { formatMinutes } from "@/lib/dates";
import type { CompiledDay } from "@/lib/ai/compile";
import { formatWeekRange, type OjtWeek } from "@/lib/reports/weeks";
import type { ReportOptions } from "@/lib/validations/report";

/** PLAN.md §4 Prompt, plus the JSON shape. Rule 17: only facts from what I provided. */
export const WEEKLY_REPORT_SYSTEM = `You write OJT weekly narrative reports for a Filipino IT student.
Write in first person, past tense, in the requested tone, length, and language.
Use ONLY facts from the provided context and logs. Never invent tasks, tools, names, numbers, or outcomes.
If a section has no supporting facts, return an empty string for it.
Return only valid JSON matching the schema below, with no markdown and no text before or after it.

JSON schema:
{
  "title": string,
  "summary": string,
  "sections": [{ "heading": string, "body": string }],
  "highlights": string[],
  "learnings": string[],
  "challenges": [{ "issue": string, "resolution"?: string }],
  "plansNextWeek"?: string
}
- "sections" must use exactly the headings in <template_sections>, in that order.
- Only include "resolution" if the logs say how the issue was handled.
- Only include "plansNextWeek" if the logs or notes mention plans.`;

const LENGTH_WORDS = { short: 250, standard: 500, detailed: 800 } as const;

const LANGUAGE_TEXT = {
  english: "English",
  filipino: "Filipino",
  taglish: "Taglish (a natural mix of English and Filipino, as Filipino students commonly write)",
} as const;

export type ReportContext = {
  companyName: string | null;
  companyOverview: string | null;
  department: string | null;
  roleTitle: string | null;
  supervisorName: string | null;
  assignment: string | null;
  toolsUsed: string[];
  extraContext: string | null;
};

export type WeeklyReportPromptInput = {
  week: OjtWeek;
  context: ReportContext;
  sections: readonly string[];
  options: Pick<ReportOptions, "tone" | "length" | "language" | "notes">;
  days: readonly CompiledDay[];
};

function lines(pairs: [label: string, value: string | null | undefined][]) {
  return pairs
    .filter(([, value]) => value && value.trim())
    .map(([label, value]) => `${label}: ${value!.trim()}`)
    .join("\n");
}

function dayBlock(day: CompiledDay) {
  const body = lines([
    ["Tasks", day.tasks],
    ["Achievements", day.achievements],
    ["Learnings", day.learnings],
    ["Challenges", day.challenges],
    ["Tools", day.tools.join(", ")],
  ]);
  return `<day date="${day.date}" weekday="${day.weekday}" hours="${formatMinutes(day.creditedMinutes)}">\n${body}\n</day>`;
}

/** Builds the system and user prompts for one week (PLAN.md §4 Prompt). */
export function buildWeeklyReportPrompt(input: WeeklyReportPromptInput): { system: string; user: string } {
  const { week, context, sections, options, days } = input;
  const range = formatWeekRange(week.weekStart, week.weekEnd);
  const totalMinutes = days.reduce((sum, d) => sum + d.creditedMinutes, 0);

  const contextText =
    lines([
      ["Company", context.companyName],
      ["Company overview", context.companyOverview],
      ["Department / team", context.department],
      ["Role / position", context.roleTitle],
      ["Supervisor", context.supervisorName],
      ["Current assignment / projects", context.assignment],
      ["Tools & technologies", context.toolsUsed.join(", ")],
      ["Extra notes", context.extraContext],
    ]) || "(none provided)";

  const user = [
    `<context>\n${contextText}\n</context>`,
    `<template_sections>\n${sections.map((s, i) => `${i + 1}. ${s}`).join("\n")}\n</template_sections>`,
    `<options>\n${lines([
      ["Week", `Week ${week.weekNumber} (${range})`],
      ["Suggested title", `Weekly Narrative Report — Week ${week.weekNumber} (${range})`],
      ["Tone", options.tone],
      ["Length", `about ${LENGTH_WORDS[options.length]} words in total`],
      ["Language", LANGUAGE_TEXT[options.language]],
      ["Total hours this week", formatMinutes(totalMinutes)],
    ])}\n</options>`,
    `<logs>\n${days.map(dayBlock).join("\n")}\n</logs>`,
    `<notes>\n${options.notes?.trim() || "(none)"}\n</notes>`,
  ].join("\n\n");

  return { system: WEEKLY_REPORT_SYSTEM, user };
}

/**
 * Copy-paste mode: chat apps have no separate system field, so system + user go in one text,
 * ending with a reminder about the output format.
 */
export function combinePromptForChat(prompt: { system: string; user: string }): string {
  return `${prompt.system}\n\n${prompt.user}\n\nReply with only the JSON object.`;
}
