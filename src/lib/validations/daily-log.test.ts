import { describe, expect, it } from "vitest";
import { contextSchema } from "./context";
import { dailyLogSchema } from "./daily-log";

const valid = {
  date: "2027-01-11",
  tasks: "Set up laptops for new hires",
  achievements: "",
  learnings: "  Imaging with Clonezilla  ",
  challenges: "",
  tools: ["Clonezilla", " clonezilla ", "Windows 11"],
};

describe("dailyLogSchema", () => {
  it("trims text, turns empty optional fields into null and cleans tools", () => {
    const parsed = dailyLogSchema.parse(valid);
    expect(parsed).toMatchObject({
      achievements: null,
      learnings: "Imaging with Clonezilla",
      tools: ["Clonezilla", "Windows 11"],
    });
  });

  it("requires tasks", () => {
    const result = dailyLogSchema.safeParse({ ...valid, tasks: "   " });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toMatch(/at least one task/);
  });

  it("rejects an invalid date", () => {
    expect(dailyLogSchema.safeParse({ ...valid, date: "2027-02-30" }).success).toBe(false);
  });
});

describe("contextSchema", () => {
  it("keeps tools as a clean list and empty text as null", () => {
    const parsed = contextSchema.parse({
      companyName: "Acme",
      companyOverview: "",
      department: "IT",
      roleTitle: "",
      supervisorName: "",
      assignment: "Help desk",
      toolsUsed: ["Jira", "jira"],
      extraContext: "",
    });
    expect(parsed).toMatchObject({ companyOverview: null, toolsUsed: ["Jira"] });
  });
});
