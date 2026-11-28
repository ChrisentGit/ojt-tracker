import { describe, expect, it, vi } from "vitest";
import { generateWeeklyReport, getConfiguredProvider, type ReportProvider } from "./provider";

const VALID = JSON.stringify({
  title: "Week 1",
  summary: "Summary",
  sections: [{ heading: "Introduction", body: "Body" }],
});
const PROMPT = { system: "system", user: "user" };

/** Tests never call a real API (CLAUDE.md): this mock returns canned answers in order. */
function mockProvider(...answers: (string | Error)[]): ReportProvider & { complete: ReturnType<typeof vi.fn> } {
  const complete = vi.fn(async () => {
    const next = answers.shift();
    if (next instanceof Error) throw next;
    return next ?? "";
  });
  return { name: "mock", model: "mock-1", complete };
}

describe("generateWeeklyReport (API mode, mocked)", () => {
  it("returns the parsed report", async () => {
    const provider = mockProvider(VALID);
    expect(await generateWeeklyReport(PROMPT, provider)).toMatchObject({ ok: true });
    expect(provider.complete).toHaveBeenCalledTimes(1);
  });

  it("retries once on invalid JSON", async () => {
    const provider = mockProvider("not json", VALID);
    expect((await generateWeeklyReport(PROMPT, provider)).ok).toBe(true);
    expect(provider.complete).toHaveBeenCalledTimes(2);
  });

  it("gives up with a friendly error after the retry", async () => {
    const provider = mockProvider("not json", "still not json", VALID);
    const result = await generateWeeklyReport(PROMPT, provider);
    expect(result.ok).toBe(false);
    expect(provider.complete).toHaveBeenCalledTimes(2);
  });

  it("returns a friendly error when the service fails", async () => {
    const result = await generateWeeklyReport(PROMPT, mockProvider(new Error("timeout")));
    expect(result).toEqual({ ok: false, error: "The AI service didn't respond. Please try again later." });
  });
});

describe("getConfiguredProvider", () => {
  it("has no provider yet: copy-paste mode only", () => {
    expect(getConfiguredProvider()).toBeNull();
  });
});
