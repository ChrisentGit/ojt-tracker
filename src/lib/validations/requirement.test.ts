import { describe, expect, it } from "vitest";
import {
  normalizeFileLink,
  requirementFormSchema,
  setRequirementDoneSchema,
  updateRequirementSchema,
} from "./requirement";

describe("normalizeFileLink", () => {
  it("keeps http(s) links", () => {
    expect(normalizeFileLink("https://drive.google.com/file/d/abc/view")).toBe(
      "https://drive.google.com/file/d/abc/view",
    );
    expect(normalizeFileLink("  http://example.com/moa.pdf ")).toBe("http://example.com/moa.pdf");
  });

  it("adds https:// when the scheme is missing", () => {
    expect(normalizeFileLink("drive.google.com/file/d/abc")).toBe("https://drive.google.com/file/d/abc");
  });

  it("rejects other schemes and things that aren't links", () => {
    expect(normalizeFileLink("javascript:alert(1)")).toBeNull();
    expect(normalizeFileLink("JavaScript:alert(1)")).toBeNull();
    expect(normalizeFileLink("data:text/html,<script>")).toBeNull();
    expect(normalizeFileLink("file:///C:/moa.pdf")).toBeNull();
    expect(normalizeFileLink("my medical cert")).toBeNull();
    expect(normalizeFileLink("localhost")).toBeNull();
  });
});

describe("requirementFormSchema", () => {
  const valid = { name: "Medical certificate", dueDate: "2027-02-15", fileUrl: "", notes: "" };

  it("accepts a name alone and turns blank optional fields into null", () => {
    const parsed = requirementFormSchema.parse({ ...valid, name: "  MOA  ", dueDate: "" });
    expect(parsed).toEqual({ name: "MOA", dueDate: null, fileUrl: null, notes: null });
  });

  it("keeps a due date and normalizes the link", () => {
    const parsed = requirementFormSchema.parse({ ...valid, fileUrl: "drive.google.com/x" });
    expect(parsed.dueDate).toBe("2027-02-15");
    expect(parsed.fileUrl).toBe("https://drive.google.com/x");
  });

  it("rejects an empty name, a bad date and an unsafe link", () => {
    expect(requirementFormSchema.safeParse({ ...valid, name: "   " }).success).toBe(false);
    expect(requirementFormSchema.safeParse({ ...valid, dueDate: "2027-02-30" }).success).toBe(false);
    expect(requirementFormSchema.safeParse({ ...valid, fileUrl: "javascript:alert(1)" }).success).toBe(false);
  });
});

describe("update and done schemas", () => {
  it("require an id", () => {
    const form = { name: "MOA", dueDate: "", fileUrl: "", notes: "" };
    expect(updateRequirementSchema.safeParse(form).success).toBe(false);
    expect(updateRequirementSchema.safeParse({ ...form, id: "req-moa" }).success).toBe(true);
    expect(setRequirementDoneSchema.safeParse({ id: "req-moa", done: true }).success).toBe(true);
    expect(setRequirementDoneSchema.safeParse({ id: "", done: true }).success).toBe(false);
    expect(setRequirementDoneSchema.safeParse({ id: "req-moa", done: "yes" }).success).toBe(false);
  });
});
