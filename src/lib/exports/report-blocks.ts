/**
 * Turns a saved Tiptap document (WeeklyReport.content) into a small, renderer-neutral list of
 * blocks. The PDF and DOCX exports both render from this, so they always show the same text.
 */

export type TextRun = { text: string; bold?: boolean; italic?: boolean; underline?: boolean };

export type ListItem = { runs: TextRun[]; depth: number };

export type ReportBlock =
  | { type: "heading"; level: 1 | 2 | 3; runs: TextRun[] }
  | { type: "paragraph"; runs: TextRun[] }
  | { type: "quote"; runs: TextRun[] }
  | { type: "list"; ordered: boolean; items: ListItem[] }
  | { type: "rule" };

type Node = {
  type?: unknown;
  text?: unknown;
  attrs?: { level?: unknown } | null;
  marks?: { type?: unknown }[] | null;
  content?: unknown;
};

const children = (node: Node): Node[] =>
  Array.isArray(node.content) ? (node.content.filter((c) => c && typeof c === "object") as Node[]) : [];

/** Inline content → text runs. A hard break becomes "\n". Adjacent runs with the same style merge. */
function inlineRuns(node: Node): TextRun[] {
  const runs: TextRun[] = [];
  const push = (run: TextRun) => {
    const last = runs.at(-1);
    if (last && !!last.bold === !!run.bold && !!last.italic === !!run.italic && !!last.underline === !!run.underline) {
      last.text += run.text;
    } else {
      runs.push({ ...run });
    }
  };

  for (const child of children(node)) {
    if (child.type === "hardBreak") {
      push({ text: "\n" });
    } else if (typeof child.text === "string") {
      const marks = new Set((child.marks ?? []).map((m) => m?.type));
      push({
        text: child.text,
        ...(marks.has("bold") && { bold: true }),
        ...(marks.has("italic") && { italic: true }),
        ...(marks.has("underline") && { underline: true }),
      });
    } else {
      for (const run of inlineRuns(child)) push(run);
    }
  }
  return runs;
}

const isBlank = (runs: TextRun[]) => runs.every((r) => r.text.trim() === "");

/** Plain text of any node (used for unknown block types). */
function plainText(node: Node): string {
  if (typeof node.text === "string") return node.text;
  return children(node).map(plainText).join(node.type === "doc" ? "\n" : "");
}

function listItems(list: Node, depth: number): ListItem[] {
  const items: ListItem[] = [];
  for (const item of children(list)) {
    const runs: TextRun[] = [];
    const nested: ListItem[] = [];
    for (const part of children(item)) {
      if (part.type === "bulletList" || part.type === "orderedList") {
        nested.push(...listItems(part, depth + 1));
      } else {
        const partRuns = inlineRuns(part);
        if (isBlank(partRuns)) continue;
        if (runs.length > 0) runs.push({ text: "\n" });
        runs.push(...partRuns);
      }
    }
    if (!isBlank(runs)) items.push({ runs, depth });
    items.push(...nested);
  }
  return items;
}

function toBlocks(node: Node): ReportBlock[] {
  switch (node.type) {
    case "heading": {
      const runs = inlineRuns(node);
      if (isBlank(runs)) return [];
      const level = node.attrs?.level;
      return [{ type: "heading", level: level === 1 || level === 3 ? level : 2, runs }];
    }
    case "paragraph":
    case "codeBlock": {
      const runs = inlineRuns(node);
      return isBlank(runs) ? [] : [{ type: "paragraph", runs }];
    }
    case "blockquote":
      return children(node)
        .flatMap(toBlocks)
        .map((b) => (b.type === "paragraph" ? { type: "quote" as const, runs: b.runs } : b));
    case "bulletList":
    case "orderedList": {
      const items = listItems(node, 0);
      return items.length === 0 ? [] : [{ type: "list", ordered: node.type === "orderedList", items }];
    }
    case "horizontalRule":
      return [{ type: "rule" }];
    default: {
      const text = plainText(node).trim();
      return text ? [{ type: "paragraph", runs: [{ text }] }] : [];
    }
  }
}

/** Saved report content (unknown JSON) → blocks. Anything that isn't a Tiptap doc gives []. */
export function tiptapToBlocks(content: unknown): ReportBlock[] {
  if (!content || typeof content !== "object" || (content as Node).type !== "doc") return [];
  return children(content as Node).flatMap(toBlocks);
}
