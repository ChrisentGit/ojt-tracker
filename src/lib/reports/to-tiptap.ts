import type { ReportJson } from "@/lib/ai/schema";

/** Minimal Tiptap/ProseMirror JSON shape (kept local so this stays a pure, dependency-free module). */
export type TiptapNode = {
  type: string;
  attrs?: Record<string, unknown>;
  content?: TiptapNode[];
  text?: string;
};

export type TiptapDoc = { type: "doc"; content: TiptapNode[] };

const text = (value: string): TiptapNode => ({ type: "text", text: value });

/** Splits on blank lines (and single newlines) into paragraphs; skips empty ones. */
function paragraphs(body: string): TiptapNode[] {
  return body
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => ({ type: "paragraph", content: [text(p)] }));
}

const heading = (value: string): TiptapNode => ({
  type: "heading",
  attrs: { level: 2 },
  content: [text(value)],
});

function bulletList(items: string[]): TiptapNode {
  return {
    type: "bulletList",
    content: items.map((item) => ({ type: "listItem", content: [{ type: "paragraph", content: [text(item)] }] })),
  };
}

/**
 * Converts the AI's report JSON into an editable document. Template sections come first
 * (empty ones are skipped). Highlights, learnings, challenges and plans are added only when
 * no template section already covers them, so nothing appears twice.
 */
export function reportJsonToTiptap(report: ReportJson): TiptapDoc {
  const content: TiptapNode[] = [...paragraphs(report.summary)];
  const headings = report.sections.map((s) => s.heading.toLowerCase());
  const covered = (word: string) => headings.some((h) => h.includes(word));

  for (const section of report.sections) {
    const body = paragraphs(section.body);
    if (body.length === 0) continue;
    content.push(heading(section.heading), ...body);
  }

  if (report.highlights.length > 0 && !covered("highlight")) {
    content.push(heading("Highlights"), bulletList(report.highlights));
  }
  if (report.learnings.length > 0 && !covered("learning")) {
    content.push(heading("Key Learnings"), bulletList(report.learnings));
  }
  if (report.challenges.length > 0 && !covered("challenge")) {
    content.push(
      heading("Challenges"),
      bulletList(report.challenges.map((c) => (c.resolution ? `${c.issue} — ${c.resolution}` : c.issue))),
    );
  }
  if (report.plansNextWeek && !covered("plan")) {
    content.push(heading("Plans for Next Week"), ...paragraphs(report.plansNextWeek));
  }

  return { type: "doc", content: content.length > 0 ? content : [{ type: "paragraph" }] };
}
