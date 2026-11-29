import "server-only";
import type { NextRequest } from "next/server";
import type { z } from "zod";
import { auth } from "@/lib/auth";
import { formatInManila } from "@/lib/dates";
import { PAPER_COOKIE, type PaperSize, toPaperSize } from "@/lib/exports/files";
import { searchParamsObject } from "@/lib/validations/exports";

export const CONTENT_TYPES = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  json: "application/json",
} as const;

/**
 * Shared shell for every export route: session check (middleware also guards /api), Zod-validated
 * query, then a file download. Errors become short plain-text responses, never stack traces.
 */
export async function exportRoute<T extends { paper?: PaperSize }>(
  request: NextRequest,
  label: string,
  schema: z.ZodType<T>,
  build: (query: T & { paper: PaperSize }) => Promise<{ body: Uint8Array | string; filename: string; type: keyof typeof CONTENT_TYPES } | null>,
): Promise<Response> {
  const session = await auth();
  if (!session?.user) return new Response("Please log in first.", { status: 401 });

  const parsed = schema.safeParse(searchParamsObject(request.nextUrl.searchParams));
  if (!parsed.success) {
    return new Response(parsed.error.issues[0]?.message ?? "Invalid request", { status: 400 });
  }
  const paper = parsed.data.paper ?? toPaperSize(request.cookies.get(PAPER_COOKIE)?.value);

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    // A PDF layout bug must never leave the download hanging.
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(`${label} timed out`)), EXPORT_TIMEOUT_MS);
    });
    const file = await Promise.race([build({ ...parsed.data, paper }), timeout]);
    if (!file) return new Response("Nothing to export there.", { status: 404 });
    return new Response(file.body as BodyInit, {
      headers: {
        "Content-Type": CONTENT_TYPES[file.type],
        "Content-Disposition": `attachment; filename="${file.filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error(`${label} failed`, error);
    return new Response("Couldn't create that file. Please try again.", { status: 500 });
  } finally {
    clearTimeout(timer);
  }
}

const EXPORT_TIMEOUT_MS = 30_000;

/** "Nov 30, 2026 4:05 PM" in Manila time (shown on generated files). */
export const generatedOn = () => formatInManila(new Date(), "MMM d, yyyy h:mm a");
