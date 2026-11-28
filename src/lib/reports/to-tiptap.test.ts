import { describe, expect, it } from "vitest";
import type { ReportJson } from "@/lib/ai/schema";
import { reportJsonToTiptap, type TiptapNode } from "./to-tiptap";

const base: ReportJson = {
  title: "Week 1",
  summary: "This week I set up laptops.",
  sections: [
    { heading: "Introduction", body: "First paragraph.\n\nSecond paragraph." },
    { heading: "Plans for Next Week", body: "" },
  ],
  highlights: ["Imaged 5 laptops"],
  learnings: [],
  challenges: [{ issue: "USB boot failed", resolution: "Turned off Secure Boot" }],
  plansNextWeek: undefined,
};

const headings = (nodes: TiptapNode[]) =>
  nodes.filter((n) => n.type === "heading").map((n) => n.content?.[0]?.text);

describe("reportJsonToTiptap", () => {
  const doc = reportJsonToTiptap(base);

  it("starts with the summary and splits section bodies into paragraphs", () => {
    expect(doc.content[0]).toEqual({ type: "paragraph", content: [{ type: "text", text: "This week I set up laptops." }] });
    expect(doc.content.slice(1, 4).map((n) => n.type)).toEqual(["heading", "paragraph", "paragraph"]);
  });

  it("skips empty sections and empty lists", () => {
    expect(headings(doc.content)).toEqual(["Introduction", "Highlights", "Challenges"]);
  });

  it("joins a challenge with its resolution", () => {
    const list = doc.content.at(-1)!;
    expect(list.type).toBe("bulletList");
    expect(list.content?.[0]?.content?.[0]?.content?.[0]?.text).toBe("USB boot failed — Turned off Secure Boot");
  });

  it("doesn't repeat a part the template already covers", () => {
    const covered = reportJsonToTiptap({
      ...base,
      sections: [{ heading: "Challenges and Solutions", body: "Handled USB boot issue." }],
    });
    expect(headings(covered.content)).toEqual(["Challenges and Solutions", "Highlights"]);
  });

  it("never returns an empty document", () => {
    const empty = reportJsonToTiptap({ ...base, summary: "", sections: [{ heading: "A", body: "" }], highlights: [], challenges: [] });
    expect(empty.content).toEqual([{ type: "paragraph" }]);
  });
});
