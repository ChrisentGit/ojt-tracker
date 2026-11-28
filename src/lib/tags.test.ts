import { describe, expect, it } from "vitest";
import { MAX_TAGS, normalizeTags, rankTags, suggestTags } from "./tags";

describe("normalizeTags", () => {
  it("trims, collapses spaces and drops empties", () => {
    expect(normalizeTags(["  VS   Code ", "", "   "])).toEqual(["VS Code"]);
  });

  it("removes case-insensitive duplicates, keeping the first spelling", () => {
    expect(normalizeTags(["Git", "git", "GIT", "Jira"])).toEqual(["Git", "Jira"]);
  });

  it("caps the number of tags", () => {
    const many = Array.from({ length: 40 }, (_, i) => `tool${i}`);
    expect(normalizeTags(many)).toHaveLength(MAX_TAGS);
  });
});

describe("rankTags", () => {
  it("orders by how often a tag is used, then alphabetically", () => {
    expect(
      rankTags([
        ["Git", "Jira"],
        ["git", "Excel"],
        ["Jira", "Git"],
      ]),
    ).toEqual(["Git", "Jira", "Excel"]);
  });
});

describe("suggestTags", () => {
  const pool = ["Git", "GitHub", "Jira", "Google Sheets", "Figma"];

  it("puts prefix matches before contains matches", () => {
    expect(suggestTags("gi", pool, [])).toEqual(["Git", "GitHub"]);
    expect(suggestTags("g", pool, [])).toEqual(["Git", "GitHub", "Google Sheets", "Figma"]);
  });

  it("leaves out tags already selected (case-insensitive)", () => {
    expect(suggestTags("git", pool, ["git"])).toEqual(["GitHub"]);
  });

  it("returns the top of the pool for an empty query", () => {
    expect(suggestTags("", pool, ["Git"], 2)).toEqual(["GitHub", "Jira"]);
  });
});
