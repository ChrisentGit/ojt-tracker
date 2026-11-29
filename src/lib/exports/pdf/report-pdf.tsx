import { Document, Page, renderToBuffer, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { ComponentProps } from "react";
import "./setup";
import { formatMinutes } from "@/lib/dates";
import type { PaperSize } from "@/lib/exports/files";
import type { ReportBlock, TextRun } from "@/lib/exports/report-blocks";
import {
  type CompilationCover,
  courseAndSchool,
  type ExportProfile,
  type ReportExport,
} from "@/lib/exports/types";

const INK = "#111111";
const MUTED = "#555555";
const LINE = "#b5b5b5";

// Standard PDF fonts (no downloads needed). Times reads like a printed narrative report.
const FONT = { regular: "Times-Roman", bold: "Times-Bold", italic: "Times-Italic", boldItalic: "Times-BoldItalic" };

const BODY_LINE = "17pt";

const s = StyleSheet.create({
  // No lineHeight on the page: react-pdf then fails to draw the page-number footer.
  page: { paddingTop: 56, paddingBottom: 56, paddingHorizontal: 64, fontFamily: FONT.regular, fontSize: 11.5, color: INK },
  header: { borderBottom: `1 solid ${LINE}`, paddingBottom: 8, marginBottom: 16, flexDirection: "row", justifyContent: "space-between" },
  headerLeft: { flex: 1 },
  headerRightBox: { alignItems: "flex-end" },
  headerRight: { textAlign: "right", color: MUTED, fontSize: 10 },
  headerName: { fontFamily: FONT.bold, fontSize: 11 },
  headerMeta: { color: MUTED, fontSize: 10 },
  title: { fontFamily: FONT.bold, fontSize: 15, textAlign: "center", marginBottom: 14, lineHeight: 1.3 },
  h1: { fontFamily: FONT.bold, fontSize: 14, marginTop: 10, marginBottom: 4 },
  h2: { fontFamily: FONT.bold, fontSize: 12.5, marginTop: 10, marginBottom: 3 },
  h3: { fontFamily: FONT.boldItalic, fontSize: 11.5, marginTop: 8, marginBottom: 2 },
  // 1.5 line spacing (11.5pt × 1.5 ≈ 17pt), written in points ON PURPOSE. In react-pdf 4.x a bare
  // number is a multiplier that compounds through nested text runs (and `17` would mean 17×, which
  // can make layout loop forever); on the page it also stops the page-number footer drawing.
  paragraph: { marginBottom: 7, textAlign: "justify", lineHeight: BODY_LINE },
  quote: { marginBottom: 7, marginLeft: 18, color: MUTED, fontFamily: FONT.italic, lineHeight: BODY_LINE },
  listItem: { flexDirection: "row", marginBottom: 3 },
  marker: { width: 16, lineHeight: BODY_LINE },
  listText: { flex: 1, lineHeight: BODY_LINE },
  rule: { borderBottom: `0.75 solid ${LINE}`, marginVertical: 8 },
  footer: { position: "absolute", bottom: 26, left: 64, right: 64, alignItems: "center", fontSize: 9, color: MUTED },
  cover: { flex: 1, justifyContent: "center", alignItems: "center", textAlign: "center" },
  coverTitle: { fontFamily: FONT.bold, fontSize: 24, letterSpacing: 1, marginBottom: 12 },
  coverSub: { fontSize: 13, color: MUTED, marginBottom: 48 },
  coverLabel: { fontSize: 10, color: MUTED, marginTop: 16, textTransform: "uppercase", letterSpacing: 1 },
  coverValue: { fontFamily: FONT.bold, fontSize: 13, marginTop: 3 },
  coverPlain: { fontSize: 12 },
});

function fontFor(run: TextRun) {
  if (run.bold && run.italic) return FONT.boldItalic;
  if (run.bold) return FONT.bold;
  if (run.italic) return FONT.italic;
  return undefined; // inherit
}

function Runs({ runs }: { runs: TextRun[] }) {
  return runs.map((run, i) => (
    <Text
      key={i}
      style={{
        ...(fontFor(run) && { fontFamily: fontFor(run) }),
        ...(run.underline && { textDecoration: "underline" }),
      }}
    >
      {run.text}
    </Text>
  ));
}

function Block({ block }: { block: ReportBlock }) {
  switch (block.type) {
    case "heading":
      return (
        <Text style={block.level === 1 ? s.h1 : block.level === 2 ? s.h2 : s.h3} minPresenceAhead={40}>
          <Runs runs={block.runs} />
        </Text>
      );
    case "paragraph":
      return (
        <Text style={s.paragraph}>
          <Runs runs={block.runs} />
        </Text>
      );
    case "quote":
      return (
        <Text style={s.quote}>
          <Runs runs={block.runs} />
        </Text>
      );
    case "rule":
      return <View style={s.rule} />;
    case "list": {
      // Numbering restarts per depth so nested lists count from 1.
      const counters: number[] = [];
      return (
        <View style={{ marginBottom: 6 }}>
          {block.items.map((item, i) => {
            counters.length = item.depth + 1;
            counters[item.depth] = (counters[item.depth] ?? 0) + 1;
            const marker = block.ordered ? `${counters[item.depth]}.` : item.depth === 0 ? "•" : "–";
            return (
              // No wrap={false}: an item taller than a page could never be placed.
              <View key={i} style={[s.listItem, { marginLeft: 6 + item.depth * 16 }]}>
                <Text style={s.marker}>{marker}</Text>
                <Text style={s.listText}>
                  <Runs runs={item.runs} />
                </Text>
              </View>
            );
          })}
        </View>
      );
    }
  }
}

function ReportHeader({ report, profile }: { report: ReportExport; profile: ExportProfile }) {
  return (
    <View style={s.header}>
      <View style={s.headerLeft}>
        <Text style={s.headerName}>{profile.studentName || "Weekly report"}</Text>
        {profile.companyName && <Text style={s.headerMeta}>{profile.companyName}</Text>}
      </View>
      <View style={s.headerRightBox}>
        <Text style={s.headerRight}>Week {report.weekNumber} · {report.rangeLabel}</Text>
        <Text style={s.headerRight}>{formatMinutes(report.creditedMinutes)} rendered</Text>
      </View>
    </View>
  );
}

function ReportBody({ report }: { report: ReportExport }) {
  return (
    <>
      <Text style={s.title}>{report.title}</Text>
      {report.blocks.map((block, i) => (
        <Block key={i} block={block} />
      ))}
    </>
  );
}

function PageNumber() {
  return (
    <View style={s.footer} fixed>
      <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
    </View>
  );
}

/** One weekly report: header (name, company, week, dates, hours) + the edited text. */
export function ReportPdf({ report, profile, paper }: { report: ReportExport; profile: ExportProfile; paper: PaperSize }) {
  return (
    <Document title={report.title} author={profile.studentName ?? undefined}>
      <Page size={paper} style={s.page}>
        <ReportHeader report={report} profile={profile} />
        <ReportBody report={report} />
        <PageNumber />
      </Page>
    </Document>
  );
}

function CoverItem({ label, value, plain }: { label: string; value: string | null | undefined; plain?: string | null }) {
  if (!value) return null;
  return (
    <>
      <Text style={s.coverLabel}>{label}</Text>
      <Text style={s.coverValue}>{value}</Text>
      {plain ? <Text style={s.coverPlain}>{plain}</Text> : null}
    </>
  );
}

/** Full narrative compilation: a cover page, then each report starting on a new page. */
export function CompilationPdf(props: {
  reports: ReportExport[];
  cover: CompilationCover;
  profile: ExportProfile;
  paper: PaperSize;
}) {
  const { reports, cover, profile, paper } = props;
  const company = [profile.department, profile.companyName].filter(Boolean).join(", ");

  return (
    <Document title="OJT Narrative Report" author={profile.studentName ?? undefined}>
      <Page size={paper} style={s.page}>
        <View style={s.cover}>
          <Text style={s.coverTitle}>OJT NARRATIVE REPORT</Text>
          <Text style={s.coverSub}>
            {reports.length === 1 ? "1 weekly report" : `${reports.length} weekly reports`} · {cover.ojtRangeLabel}
          </Text>
          <CoverItem label="Submitted by" value={profile.studentName} plain={courseAndSchool(profile)} />
          <CoverItem label="Training establishment" value={company} plain={profile.roleTitle} />
          <CoverItem label="Supervisor" value={profile.supervisorName} />
          <CoverItem label="Hours rendered" value={formatMinutes(cover.totalCreditedMinutes)} />
        </View>
      </Page>
      {reports.map((report) => (
        <Page key={report.weekNumber} size={paper} style={s.page}>
          <ReportHeader report={report} profile={profile} />
          <ReportBody report={report} />
          <PageNumber />
        </Page>
      ))}
    </Document>
  );
}

export async function renderReportPdf(props: ComponentProps<typeof ReportPdf>): Promise<Uint8Array> {
  return new Uint8Array(await renderToBuffer(<ReportPdf {...props} />));
}

export async function renderCompilationPdf(props: ComponentProps<typeof CompilationPdf>): Promise<Uint8Array> {
  return new Uint8Array(await renderToBuffer(<CompilationPdf {...props} />));
}
