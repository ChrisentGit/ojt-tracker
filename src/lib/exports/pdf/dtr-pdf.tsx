import { Document, Page, renderToBuffer, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { ComponentProps } from "react";
import "./setup";
import { formatMinutes } from "@/lib/dates";
import type { DtrSheet } from "@/lib/exports/dtr-sheet";
import type { PaperSize } from "@/lib/exports/files";
import { courseAndSchool, type ExportProfile } from "@/lib/exports/types";

const INK = "#111111";
const MUTED = "#555555";
const LINE = "#9a9a9a";
const SHADE = "#f1f1f1";

const COLUMNS = { day: "13%", in: "15%", out: "15%", brk: "10%", hours: "12%", remarks: "35%" } as const;

const s = StyleSheet.create({
  page: { paddingTop: 36, paddingBottom: 40, paddingHorizontal: 40, fontFamily: "Helvetica", fontSize: 8.5, color: INK },
  title: { fontFamily: "Helvetica-Bold", fontSize: 14, textAlign: "center", letterSpacing: 1.5 },
  subtitle: { fontSize: 10, textAlign: "center", color: MUTED, marginTop: 3, marginBottom: 12 },
  info: { flexDirection: "row", flexWrap: "wrap", marginBottom: 10, borderTop: `1 solid ${LINE}`, paddingTop: 6 },
  infoItem: { width: "50%", flexDirection: "row", marginBottom: 3 },
  infoLabel: { width: 70, color: MUTED },
  infoValue: { flex: 1, fontFamily: "Helvetica-Bold" },
  table: { borderTop: `1 solid ${INK}`, borderLeft: `1 solid ${INK}` },
  row: { flexDirection: "row" },
  headRow: { flexDirection: "row", backgroundColor: SHADE },
  cell: { borderRight: `1 solid ${INK}`, borderBottom: `0.5 solid ${LINE}`, paddingVertical: 2.5, paddingHorizontal: 3 },
  headCell: { borderRight: `1 solid ${INK}`, borderBottom: `1 solid ${INK}`, paddingVertical: 3, paddingHorizontal: 3, fontFamily: "Helvetica-Bold" },
  offRow: { backgroundColor: "#fafafa", color: MUTED },
  center: { textAlign: "center" },
  right: { textAlign: "right" },
  totalRow: { flexDirection: "row", borderBottom: `1 solid ${INK}`, backgroundColor: SHADE, fontFamily: "Helvetica-Bold" },
  certify: { marginTop: 14, fontSize: 8.5, color: MUTED, lineHeight: 1.4 },
  signatures: { flexDirection: "row", justifyContent: "space-between", marginTop: 34 },
  signature: { width: "42%", alignItems: "center" },
  signLine: { borderTop: `1 solid ${INK}`, width: "100%", paddingTop: 3, alignItems: "center" },
  signName: { fontFamily: "Helvetica-Bold", fontSize: 9, minHeight: 11 },
  signRole: { color: MUTED, fontSize: 8 },
  footer: { position: "absolute", bottom: 18, left: 40, right: 40, flexDirection: "row", justifyContent: "space-between", fontSize: 7, color: MUTED },
});

function Info({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <View style={s.infoItem}>
      <Text style={s.infoLabel}>{label}</Text>
      <Text style={s.infoValue}>{value || " "}</Text>
    </View>
  );
}

function HeadRow() {
  return (
    <View style={s.headRow} fixed>
      <Text style={[s.headCell, { width: COLUMNS.day }]}>Day</Text>
      <Text style={[s.headCell, s.center, { width: COLUMNS.in }]}>Time in</Text>
      <Text style={[s.headCell, s.center, { width: COLUMNS.out }]}>Time out</Text>
      <Text style={[s.headCell, s.center, { width: COLUMNS.brk }]}>Break</Text>
      <Text style={[s.headCell, s.center, { width: COLUMNS.hours }]}>Hours</Text>
      <Text style={[s.headCell, { width: COLUMNS.remarks }]}>Remarks</Text>
    </View>
  );
}

/** Printable Daily Time Record for one period, with signature lines (Sprint 7). */
export function DtrPdf(props: {
  sheet: DtrSheet;
  periodLabel: string;
  profile: ExportProfile;
  paper: PaperSize;
  generatedOn: string;
}) {
  const { sheet, periodLabel, profile, paper, generatedOn } = props;

  return (
    <Document title={`DTR – ${periodLabel}`} author={profile.studentName ?? undefined}>
      <Page size={paper} style={s.page}>
        <Text style={s.title}>DAILY TIME RECORD</Text>
        <Text style={s.subtitle}>{periodLabel}</Text>

        <View style={s.info}>
          <Info label="Name" value={profile.studentName} />
          <Info label="Company" value={profile.companyName} />
          <Info label="Course / School" value={courseAndSchool(profile)} />
          <Info label="Department" value={profile.department} />
        </View>

        <View style={s.table}>
          <HeadRow />
          {sheet.rows.map((row) => {
            const off = row.shifts.length === 0 && row.remarks.length > 0;
            return (
              <View key={row.date} style={[s.row, off ? s.offRow : {}]} wrap={false}>
                <Text style={[s.cell, { width: COLUMNS.day }]}>
                  {row.day} {row.weekday}
                </Text>
                <Text style={[s.cell, s.center, { width: COLUMNS.in }]}>
                  {row.shifts.map((sh) => sh.timeIn).join("\n")}
                </Text>
                <Text style={[s.cell, s.center, { width: COLUMNS.out }]}>
                  {row.shifts.map((sh) => sh.timeOut).join("\n")}
                </Text>
                <Text style={[s.cell, s.center, { width: COLUMNS.brk }]}>
                  {row.breakMinutes > 0 ? `${row.breakMinutes}m` : ""}
                </Text>
                <Text style={[s.cell, s.center, { width: COLUMNS.hours }]}>
                  {row.creditedMinutes > 0 ? formatMinutes(row.creditedMinutes) : ""}
                </Text>
                <Text style={[s.cell, { width: COLUMNS.remarks }]}>{row.remarks.join("; ")}</Text>
              </View>
            );
          })}
          <View style={s.totalRow} wrap={false}>
            <Text style={[s.headCell, { width: "53%", borderBottom: 0 }]}>
              Total · {sheet.daysPresent === 1 ? "1 day" : `${sheet.daysPresent} days`} present
            </Text>
            <Text style={[s.headCell, s.center, { width: COLUMNS.hours, borderBottom: 0 }]}>
              {formatMinutes(sheet.totalCreditedMinutes)}
            </Text>
            <Text style={[s.headCell, { width: COLUMNS.remarks, borderBottom: 0 }]}> </Text>
          </View>
        </View>

        <View wrap={false}>
          <Text style={s.certify}>
            I certify on my honor that the above is a true and correct report of the hours of work
            I performed during this period.
          </Text>
          <View style={s.signatures}>
            <View style={s.signature}>
              <View style={s.signLine}>
                <Text style={s.signName}>{profile.studentName ?? ""}</Text>
                <Text style={s.signRole}>Trainee</Text>
              </View>
            </View>
            <View style={s.signature}>
              <View style={s.signLine}>
                <Text style={s.signName}>{profile.supervisorName ?? ""}</Text>
                <Text style={s.signRole}>Supervisor</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={s.footer} fixed>
          <Text>Generated {generatedOn}</Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

export async function renderDtrPdf(props: ComponentProps<typeof DtrPdf>): Promise<Uint8Array> {
  return new Uint8Array(await renderToBuffer(<DtrPdf {...props} />));
}
