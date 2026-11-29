"use server";

import { revalidatePath } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import { parseReportJson } from "@/lib/ai/parse";
import type { ActionResult } from "@/lib/action-result";
import { requireAuth } from "@/lib/auth";
import { parseDateOnly } from "@/lib/dates";
import { db } from "@/lib/db";
import { reportJsonToTiptap } from "@/lib/reports/to-tiptap";
import { findOjtWeek } from "@/lib/reports/weeks";
import {
  pasteResultSchema,
  restoreVersionSchema,
  saveReportSchema,
  setReportStatusSchema,
} from "@/lib/validations/report";
import { getOjtRange } from "@/server/queries/reports";

/** A broken rule; its message is safe to show. */
class ReportError extends Error {}

function firstIssue(error: { issues: { message: string }[] }) {
  return error.issues[0]?.message ?? "Please check the form";
}

/** Plain JSON objects (Tiptap docs, report JSON, options) → Prisma's JSON input type. */
const asJson = (value: unknown) => value as Prisma.InputJsonValue;

function revalidateReport(weekStart: string) {
  revalidatePath("/reports");
  revalidatePath(`/reports/${weekStart}`);
  revalidatePath("/"); // "Needs attention" shows due/overdue reports
}

async function run<T>(label: string, work: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await work() };
  } catch (error) {
    if (error instanceof ReportError) return { ok: false, error: error.message };
    console.error(`${label} failed`, error);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

/**
 * Copy-paste mode: validates the pasted AI answer on the server and saves it as a new DRAFT
 * version (rules 16–18). An invalid answer saves nothing.
 */
export async function pasteReportResult(input: unknown): Promise<ActionResult<{ title: string }>> {
  await requireAuth();
  const parsed = pasteResultSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const { weekStart, options, text } = parsed.data;

  return run("pasteReportResult", async () => {
    const ojt = await getOjtRange();
    const week = ojt && findOjtWeek(weekStart, ojt.range);
    if (!week) throw new ReportError("That isn't one of your OJT weeks");

    const day = { gte: parseDateOnly(week.weekStart), lte: parseDateOnly(week.weekEnd) };
    const [logCount, template, existing] = await Promise.all([
      db.dailyLog.count({ where: { date: day } }),
      db.reportTemplate.findUnique({ where: { id: options.templateId }, select: { id: true } }),
      db.weeklyReport.findUnique({ where: { weekStart: parseDateOnly(weekStart) }, select: { status: true } }),
    ]);
    if (logCount === 0) throw new ReportError("Add at least one daily log for this week first");
    if (!template) throw new ReportError("That template no longer exists");
    if (existing?.status === "SUBMITTED") {
      throw new ReportError("This report is marked submitted. Move it back to draft first.");
    }

    const result = parseReportJson(text);
    if (!result.ok) throw new ReportError(result.error);
    const report = result.data;
    const content = asJson(reportJsonToTiptap(report));

    await db.$transaction(async (tx) => {
      const saved = await tx.weeklyReport.upsert({
        where: { weekStart: parseDateOnly(weekStart) },
        create: {
          weekStart: parseDateOnly(weekStart),
          weekNumber: week.weekNumber,
          templateId: template.id,
          title: report.title,
          content,
          status: "DRAFT",
        },
        // Rule 18: AI output is always a draft; the earlier text stays in the version history.
        update: { templateId: template.id, title: report.title, content, status: "DRAFT", submittedAt: null },
        select: { id: true },
      });
      await tx.weeklyReportVersion.create({
        data: {
          reportId: saved.id,
          source: "AI_PASTE",
          aiOutput: asJson(report),
          content,
          options: asJson(options),
        },
      });
    });

    revalidateReport(weekStart);
    return { title: report.title };
  });
}

/** Saves my edits from the editor as a new MANUAL_SAVE version. */
export async function saveReportContent(input: unknown): Promise<ActionResult<null>> {
  await requireAuth();
  const parsed = saveReportSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const { weekStart, title, content } = parsed.data;

  return run("saveReportContent", async () => {
    const report = await db.weeklyReport.findUnique({
      where: { weekStart: parseDateOnly(weekStart) },
      select: { id: true },
    });
    if (!report) throw new ReportError("Create the report first by pasting an AI answer");

    await db.$transaction([
      db.weeklyReport.update({ where: { id: report.id }, data: { title, content: asJson(content) } }),
      db.weeklyReportVersion.create({
        data: { reportId: report.id, source: "MANUAL_SAVE", content: asJson(content) },
      }),
    ]);
    revalidateReport(weekStart);
    return null;
  });
}

/** Rule 18: puts an earlier version's text back in the editor; it's recorded as a new version. */
export async function restoreVersion(input: unknown): Promise<ActionResult<null>> {
  await requireAuth();
  const parsed = restoreVersionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };

  return run("restoreVersion", async () => {
    const version = await db.weeklyReportVersion.findUnique({
      where: { id: parsed.data.versionId },
      select: { id: true, content: true, createdAt: true, reportId: true, report: { select: { weekStart: true } } },
    });
    if (!version) throw new ReportError("That version no longer exists");

    const content = asJson(version.content);
    await db.$transaction([
      db.weeklyReport.update({ where: { id: version.reportId }, data: { content } }),
      db.weeklyReportVersion.create({
        data: {
          reportId: version.reportId,
          source: "MANUAL_SAVE",
          content,
          options: asJson({ restoredFrom: version.id, restoredFromDate: version.createdAt.toISOString() }),
        },
      }),
    ]);
    revalidateReport(version.report.weekStart.toISOString().slice(0, 10));
    return null;
  });
}

/** Rule 14: DRAFT → FINAL → SUBMITTED (and back, if I marked it by mistake). */
export async function setReportStatus(input: unknown): Promise<ActionResult<null>> {
  await requireAuth();
  const parsed = setReportStatusSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const { weekStart, status } = parsed.data;

  return run("setReportStatus", async () => {
    const { count } = await db.weeklyReport.updateMany({
      where: { weekStart: parseDateOnly(weekStart) },
      data: { status, submittedAt: status === "SUBMITTED" ? new Date() : null },
    });
    if (count === 0) throw new ReportError("Create the report first by pasting an AI answer");
    revalidateReport(weekStart);
    return null;
  });
}
