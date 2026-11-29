import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  type ISectionOptions,
  LevelFormat,
  Packer,
  PageNumber,
  Paragraph,
  TabStopType,
  TextRun,
} from "docx";
import { formatMinutes } from "@/lib/dates";
import { DOCX_PAGE_SIZE, type PaperSize } from "@/lib/exports/files";
import type { ReportBlock, TextRun as Run } from "@/lib/exports/report-blocks";
import {
  type CompilationCover,
  courseAndSchool,
  type ExportProfile,
  type ReportExport,
} from "@/lib/exports/types";

const MARGIN = 1440; // 1 inch, in twentieths of a point
const FONT = "Times New Roman";
const MUTED = "555555";

function runs(
  items: Run[],
  extra: { bold?: boolean; italics?: boolean; color?: string; size?: number } = {},
): TextRun[] {
  return items.flatMap((run) =>
    run.text.split("\n").map(
      (text, i) =>
        new TextRun({
          text,
          break: i > 0 ? 1 : undefined,
          bold: run.bold || extra.bold,
          italics: run.italic || extra.italics,
          underline: run.underline ? {} : undefined,
          color: extra.color,
          size: extra.size,
        }),
    ),
  );
}

/** Blocks → paragraphs. Each list gets its own numbering instance so numbered lists restart at 1. */
function blockParagraphs(blocks: ReportBlock[], nextListInstance: () => number): Paragraph[] {
  return blocks.flatMap((block): Paragraph[] => {
    switch (block.type) {
      case "heading":
        return [
          new Paragraph({
            children: runs(block.runs, {
              bold: true,
              italics: block.level === 3,
              size: block.level === 1 ? 28 : block.level === 2 ? 26 : 24,
            }),
            spacing: { before: 200, after: 80 },
            keepNext: true,
          }),
        ];
      case "paragraph":
        return [new Paragraph({ children: runs(block.runs), alignment: AlignmentType.JUSTIFIED, spacing: { after: 140 } })];
      case "quote":
        return [
          new Paragraph({
            children: runs(block.runs, { italics: true, color: MUTED }),
            indent: { left: 540 },
            spacing: { after: 140 },
          }),
        ];
      case "rule":
        return [
          new Paragraph({
            children: [],
            border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "B5B5B5", space: 1 } },
            spacing: { after: 140 },
          }),
        ];
      case "list": {
        const instance = nextListInstance();
        return block.items.map(
          (item) =>
            new Paragraph({
              children: runs(item.runs),
              numbering: { reference: block.ordered ? "ordered" : "bullets", level: Math.min(item.depth, 3), instance },
              spacing: { after: 60 },
            }),
        );
      }
    }
  });
}

function reportHeader(report: ReportExport, profile: ExportProfile, contentWidth: number): Paragraph[] {
  const right = [{ type: TabStopType.RIGHT, position: contentWidth }];
  return [
    new Paragraph({
      tabStops: right,
      spacing: { line: 276, after: 0 },
      children: [
        new TextRun({ text: profile.studentName || "Weekly report", bold: true, size: 22 }),
        new TextRun({ text: `\tWeek ${report.weekNumber} · ${report.rangeLabel}`, color: MUTED, size: 20 }),
      ],
    }),
    new Paragraph({
      tabStops: right,
      spacing: { line: 276, after: 240 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "B5B5B5", space: 6 } },
      children: [
        new TextRun({ text: profile.companyName ?? "", color: MUTED, size: 20 }),
        new TextRun({ text: `\t${formatMinutes(report.creditedMinutes)} rendered`, color: MUTED, size: 20 }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 240, line: 300 },
      children: [new TextRun({ text: report.title, bold: true, size: 30 })],
    }),
  ];
}

function coverParagraphs(cover: CompilationCover, profile: ExportProfile, reportCount: number): Paragraph[] {
  const centered = (children: TextRun[], before = 0, after = 0) =>
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before, after }, children });
  const item = (label: string, value: string | null | undefined, plain?: string | null) =>
    value
      ? [
          centered([new TextRun({ text: label.toUpperCase(), size: 18, color: MUTED, characterSpacing: 20 })], 320),
          centered([new TextRun({ text: value, bold: true, size: 26 })]),
          ...(plain ? [centered([new TextRun({ text: plain, size: 24 })])] : []),
        ]
      : [];
  const company = [profile.department, profile.companyName].filter(Boolean).join(", ");

  return [
    centered([new TextRun({ text: "OJT NARRATIVE REPORT", bold: true, size: 48, characterSpacing: 20 })], 3200, 120),
    centered(
      [
        new TextRun({
          text: `${reportCount === 1 ? "1 weekly report" : `${reportCount} weekly reports`} · ${cover.ojtRangeLabel}`,
          size: 26,
          color: MUTED,
        }),
      ],
      0,
      960,
    ),
    ...item("Submitted by", profile.studentName, courseAndSchool(profile)),
    ...item("Training establishment", company, profile.roleTitle),
    ...item("Supervisor", profile.supervisorName),
    ...item("Hours rendered", formatMinutes(cover.totalCreditedMinutes)),
  ];
}

/**
 * Builds a Word document: one weekly report, or the full compilation when `cover` is given
 * (cover page, then each report in its own section so it starts on a new page).
 */
export function buildReportDocx(input: {
  reports: ReportExport[];
  profile: ExportProfile;
  paper: PaperSize;
  cover?: CompilationCover;
  title: string;
}): Document {
  const { reports, profile, paper, cover } = input;
  const size = DOCX_PAGE_SIZE[paper];
  const contentWidth = size.width - 2 * MARGIN;
  let listInstance = 0;
  const nextListInstance = () => ++listInstance;

  const page = { size, margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN } };
  const footer = new Footer({
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ children: [PageNumber.CURRENT, " / ", PageNumber.TOTAL_PAGES], size: 18, color: MUTED })],
      }),
    ],
  });

  const sections: ISectionOptions[] = [];
  if (cover) {
    sections.push({ properties: { page }, children: coverParagraphs(cover, profile, reports.length) });
  }
  for (const report of reports) {
    sections.push({
      properties: { page },
      footers: { default: footer },
      children: [...reportHeader(report, profile, contentWidth), ...blockParagraphs(report.blocks, nextListInstance)],
    });
  }

  const levels = (format: (typeof LevelFormat)[keyof typeof LevelFormat], texts: string[]) =>
    texts.map((text, level) => ({
      level,
      format,
      text,
      alignment: AlignmentType.LEFT,
      style: { paragraph: { indent: { left: 540 + level * 360, hanging: 300 } } },
    }));

  return new Document({
    title: input.title,
    creator: profile.studentName ?? undefined,
    styles: {
      default: {
        document: { run: { font: FONT, size: 24 }, paragraph: { spacing: { line: 360 } } },
      },
    },
    numbering: {
      config: [
        { reference: "bullets", levels: levels(LevelFormat.BULLET, ["•", "–", "•", "–"]) },
        { reference: "ordered", levels: levels(LevelFormat.DECIMAL, ["%1.", "%2.", "%3.", "%4."]) },
      ],
    },
    sections,
  });
}

export async function docxToBuffer(doc: Document): Promise<Uint8Array> {
  return new Uint8Array(await Packer.toBuffer(doc));
}
