import { describe, expect, it } from "vitest";
import { compileWeekLogs, type LogForReport } from "./compile";
import { buildWeeklyReportPrompt, combinePromptForChat, WEEKLY_REPORT_SYSTEM } from "./prompts/weekly-report";

const WEEK = { weekNumber: 3, weekStart: "2027-02-08", weekEnd: "2027-02-14" };

const log = (date: string, tasks: string, extra: Partial<LogForReport> = {}): LogForReport => ({
  date,
  tasks,
  achievements: null,
  learnings: null,
  challenges: null,
  tools: [],
  ...extra,
});

const LOGS = [
  log("2027-02-10", "Imaged 5 laptops", { tools: ["Clonezilla"], challenges: "USB boot failed" }),
  log("2027-02-08", "Orientation with the IT team", { learnings: "Ticket priorities" }),
  log("2027-02-15", "Next week's task"), // outside the week
];

const days = compileWeekLogs({
  logs: LOGS,
  creditedByDate: new Map([
    ["2027-02-08", 480],
    ["2027-02-10", 450],
  ]),
  weekStart: WEEK.weekStart,
  weekEnd: WEEK.weekEnd,
});

describe("compileWeekLogs", () => {
  it("keeps only the week's logs, oldest first, with weekday and credited hours", () => {
    expect(days.map((d) => [d.date, d.weekday, d.creditedMinutes])).toEqual([
      ["2027-02-08", "Monday", 480],
      ["2027-02-10", "Wednesday", 450],
    ]);
  });
});

describe("buildWeeklyReportPrompt", () => {
  const prompt = buildWeeklyReportPrompt({
    week: WEEK,
    context: {
      companyName: "Acme Corp",
      companyOverview: null,
      department: "IT",
      roleTitle: "IT Intern",
      supervisorName: null,
      assignment: "Help desk",
      toolsUsed: ["Jira"],
      extraContext: "I'm on the help desk, not development",
    },
    sections: ["Introduction", "Tasks and Activities"],
    options: { tone: "formal", length: "short", language: "taglish", notes: "Mention the team meeting" },
    days,
  });

  it("tells the model to use only the provided facts (rule 17)", () => {
    expect(prompt.system).toBe(WEEKLY_REPORT_SYSTEM);
    expect(prompt.system).toMatch(/Use ONLY facts from the provided context and logs/);
    expect(prompt.system).toMatch(/Never invent tasks, tools, names, numbers, or outcomes/);
  });

  it("includes the context, skipping empty fields", () => {
    expect(prompt.user).toContain("Company: Acme Corp");
    expect(prompt.user).toContain("Extra notes: I'm on the help desk, not development");
    expect(prompt.user).not.toContain("Supervisor:");
  });

  it("lists the template sections in order", () => {
    expect(prompt.user).toContain("1. Introduction\n2. Tasks and Activities");
  });

  it("includes the options and week label", () => {
    expect(prompt.user).toContain("Week: Week 3 (Feb 8–14, 2027)");
    expect(prompt.user).toContain("Tone: formal");
    expect(prompt.user).toContain("about 250 words");
    expect(prompt.user).toContain("Taglish");
    expect(prompt.user).toContain("Total hours this week: 15h 30m");
  });

  it("includes every log of the week and nothing from other weeks", () => {
    expect(prompt.user).toContain('<day date="2027-02-08" weekday="Monday" hours="8h 0m">');
    expect(prompt.user).toContain("Tasks: Orientation with the IT team");
    expect(prompt.user).toContain("Learnings: Ticket priorities");
    expect(prompt.user).toContain("Tools: Clonezilla");
    expect(prompt.user).toContain("Challenges: USB boot failed");
    expect(prompt.user).not.toContain("Next week's task");
  });

  it("includes the extra notes", () => {
    expect(prompt.user).toContain("<notes>\nMention the team meeting\n</notes>");
  });

  it("combines everything into one text for chat apps", () => {
    const text = combinePromptForChat(prompt);
    expect(text.startsWith(WEEKLY_REPORT_SYSTEM)).toBe(true);
    expect(text).toContain(prompt.user);
    expect(text.endsWith("Reply with only the JSON object.")).toBe(true);
  });
});
