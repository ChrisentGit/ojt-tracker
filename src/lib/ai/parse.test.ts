import { describe, expect, it } from "vitest";
import { extractJsonText, parseReportJson } from "./parse";

const VALID = {
  title: "Weekly Narrative Report — Week 1 (Feb 8–14, 2027)",
  summary: "This week I set up laptops.",
  sections: [
    { heading: "Introduction", body: "I started at the IT help desk." },
    { heading: "Plans for Next Week", body: "" },
  ],
  highlights: ["Imaged 5 laptops"],
  learnings: ["Imaging saves time"],
  challenges: [{ issue: "USB boot failed", resolution: "Turned off Secure Boot" }],
};
const json = JSON.stringify(VALID, null, 2);

describe("extractJsonText", () => {
  it("reads a ```json fenced block", () => {
    expect(extractJsonText(`Here you go!\n\`\`\`json\n${json}\n\`\`\`\nLet me know.`)).toBe(json);
  });

  it("reads JSON surrounded by prose without fences", () => {
    expect(extractJsonText(`Sure! ${json} Hope this helps.`)).toBe(json);
  });

  it("returns null when there is no object", () => {
    expect(extractJsonText("Sorry, I can't help with that.")).toBeNull();
  });
});

describe("parseReportJson", () => {
  it("accepts a valid answer and fills missing optional lists", () => {
    const { highlights, learnings, challenges, ...minimal } = VALID;
    void highlights;
    void learnings;
    void challenges;
    const result = parseReportJson(JSON.stringify(minimal));
    expect(result).toMatchObject({ ok: true, data: { highlights: [], learnings: [], challenges: [] } });
  });

  it("accepts a fenced answer with extra text", () => {
    expect(parseReportJson(`\`\`\`json\n${json}\n\`\`\``).ok).toBe(true);
  });

  it("treats null optional fields as missing", () => {
    const result = parseReportJson(JSON.stringify({ ...VALID, plansNextWeek: null }));
    expect(result.ok && result.data.plansNextWeek).toBeUndefined();
  });

  it("repairs trailing commas", () => {
    const withComma = json.replace(/"Imaged 5 laptops"/, '"Imaged 5 laptops",');
    expect(parseReportJson(withComma).ok).toBe(true);
  });

  it("explains an empty paste", () => {
    expect(parseReportJson("   ")).toEqual({ ok: false, error: "Paste the AI's answer first." });
  });

  it("explains a missing JSON object", () => {
    const result = parseReportJson("I can't do that.");
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toMatch(/Couldn't find JSON/);
  });

  it("explains broken JSON", () => {
    const result = parseReportJson('{"title": "x", "summary": }');
    expect(!result.ok && result.error).toMatch(/broken/);
  });

  it("names the fields that don't match the schema", () => {
    const result = parseReportJson(JSON.stringify({ ...VALID, sections: [] }));
    expect(!result.ok && result.error).toMatch(/sections/);
  });
});
