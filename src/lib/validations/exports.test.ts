import { describe, expect, it } from "vitest";
import { compilationExportQuery, dtrExportQuery, reportExportQuery, searchParamsObject } from "./exports";

const q = (s: string) => searchParamsObject(new URLSearchParams(s));

describe("export query schemas", () => {
  it("accepts valid queries, with or without a paper size", () => {
    expect(dtrExportQuery.parse(q("start=2027-02-01&end=2027-02-28&paper=LETTER"))).toEqual({
      start: "2027-02-01",
      end: "2027-02-28",
      paper: "LETTER",
    });
    expect(reportExportQuery.parse(q("week=2027-02-08&format=docx&paper="))).toEqual({
      week: "2027-02-08",
      format: "docx",
    });
    expect(compilationExportQuery.parse(q("format=pdf"))).toEqual({ format: "pdf" });
  });

  it("rejects bad dates, formats and paper sizes", () => {
    expect(dtrExportQuery.safeParse(q("start=2027-02-30&end=2027-02-28")).success).toBe(false);
    expect(reportExportQuery.safeParse(q("week=2027-02-08&format=txt")).success).toBe(false);
    expect(compilationExportQuery.safeParse(q("format=pdf&paper=LEGAL")).success).toBe(false);
    expect(reportExportQuery.safeParse(q("format=pdf")).success).toBe(false);
  });
});
