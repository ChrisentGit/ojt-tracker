import { describe, expect, it } from "vitest";
import { reportJsonToTiptap } from "@/lib/reports/to-tiptap";
import { tiptapToBlocks } from "./report-blocks";

const t = (text: string, marks?: string[]) => ({ type: "text", text, ...(marks && { marks: marks.map((type) => ({ type })) }) });
const p = (...content: unknown[]) => ({ type: "paragraph", content });

describe("tiptapToBlocks", () => {
  it("returns [] for anything that isn't a Tiptap doc", () => {
    expect(tiptapToBlocks(null)).toEqual([]);
    expect(tiptapToBlocks({})).toEqual([]);
    expect(tiptapToBlocks("text")).toEqual([]);
    expect(tiptapToBlocks({ type: "doc" })).toEqual([]);
  });

  it("converts headings and paragraphs, keeping bold/italic/underline and merging same-style text", () => {
    const blocks = tiptapToBlocks({
      type: "doc",
      content: [
        { type: "heading", attrs: { level: 2 }, content: [t("Tasks")] },
        p(t("I "), t("fixed", ["bold"]), t(" the "), t("printer", ["italic", "underline"]), t(".")),
        p(t("a"), t("b")),
      ],
    });
    expect(blocks).toEqual([
      { type: "heading", level: 2, runs: [{ text: "Tasks" }] },
      {
        type: "paragraph",
        runs: [
          { text: "I " },
          { text: "fixed", bold: true },
          { text: " the " },
          { text: "printer", italic: true, underline: true },
          { text: "." },
        ],
      },
      { type: "paragraph", runs: [{ text: "ab" }] },
    ]);
  });

  it("turns hard breaks into newlines and skips empty paragraphs and headings", () => {
    const blocks = tiptapToBlocks({
      type: "doc",
      content: [p(), p(t("  ")), { type: "heading", attrs: { level: 3 } }, p(t("one"), { type: "hardBreak" }, t("two"))],
    });
    expect(blocks).toEqual([{ type: "paragraph", runs: [{ text: "one\ntwo" }] }]);
  });

  it("flattens nested lists with a depth", () => {
    const blocks = tiptapToBlocks({
      type: "doc",
      content: [
        {
          type: "orderedList",
          content: [
            {
              type: "listItem",
              content: [
                p(t("Install")),
                { type: "bulletList", content: [{ type: "listItem", content: [p(t("drivers"))] }] },
              ],
            },
            { type: "listItem", content: [p(t("Test"))] },
          ],
        },
      ],
    });
    expect(blocks).toEqual([
      {
        type: "list",
        ordered: true,
        items: [
          { runs: [{ text: "Install" }], depth: 0 },
          { runs: [{ text: "drivers" }], depth: 1 },
          { runs: [{ text: "Test" }], depth: 0 },
        ],
      },
    ]);
  });

  it("handles quotes, rules and unknown nodes", () => {
    const blocks = tiptapToBlocks({
      type: "doc",
      content: [
        { type: "blockquote", content: [p(t("quoted"))] },
        { type: "horizontalRule" },
        { type: "mystery", content: [t("still shown")] },
      ],
    });
    expect(blocks).toEqual([
      { type: "quote", runs: [{ text: "quoted" }] },
      { type: "rule" },
      { type: "paragraph", runs: [{ text: "still shown" }] },
    ]);
  });

  it("round-trips a document made from AI output", () => {
    const doc = reportJsonToTiptap({
      title: "Week 1",
      summary: "A short week.",
      sections: [{ heading: "Tasks and Activities", body: "Set up laptops." }],
      highlights: ["Imaged 5 laptops"],
      learnings: [],
      challenges: [],
      plansNextWeek: undefined,
    });
    expect(tiptapToBlocks(doc).map((b) => b.type)).toEqual(["paragraph", "heading", "paragraph", "heading", "list"]);
  });
});
