import { describe, expect, it } from "vitest";
import { exportFileName, selectCompilationReports, toPaperSize } from "./files";

describe("exportFileName", () => {
  it("makes safe ASCII names", () => {
    expect(exportFileName(["Week 3", "Feb 8–14, 2027"], "pdf")).toBe("Week-3_Feb-8-14-2027.pdf");
    expect(exportFileName(["DTR", "February 2027", "Juan Dela Cruz"], "pdf")).toBe("DTR_February-2027_Juan-Dela-Cruz.pdf");
    expect(exportFileName(["Señorita Peña"], "docx")).toBe("Senorita-Pena.docx");
  });

  it("drops empty parts and never returns an empty name", () => {
    expect(exportFileName(["Report", "", "  "], "pdf")).toBe("Report.pdf");
    expect(exportFileName(["—"], "pdf")).toBe("export.pdf");
  });
});

describe("toPaperSize", () => {
  it("defaults to A4", () => {
    expect(toPaperSize("LETTER")).toBe("LETTER");
    expect(toPaperSize("A4")).toBe("A4");
    expect(toPaperSize("letter")).toBe("A4");
    expect(toPaperSize(undefined)).toBe("A4");
  });
});

describe("selectCompilationReports", () => {
  it("keeps FINAL and SUBMITTED reports in week order", () => {
    const picked = selectCompilationReports([
      { weekStart: "2027-02-15", status: "SUBMITTED" as const },
      { weekStart: "2027-02-01", status: "FINAL" as const },
      { weekStart: "2027-02-08", status: "DRAFT" as const },
      { weekStart: "2027-02-22", status: "NOT_STARTED" as const },
    ]);
    expect(picked.map((r) => r.weekStart)).toEqual(["2027-02-01", "2027-02-15"]);
  });
});
