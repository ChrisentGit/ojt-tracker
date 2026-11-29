import type { NextRequest } from "next/server";
import { z } from "zod";
import { toManilaDateString } from "@/lib/dates";
import { exportFileName } from "@/lib/exports/files";
import { exportRoute } from "@/server/exports/respond";
import { getBackupData } from "@/server/queries/exports";

/** GET /api/exports/backup → every table as one JSON file (PLAN.md §10 backup). */
export function GET(request: NextRequest) {
  return exportRoute(request, "Backup export", z.object({}), async () => {
    const data = await getBackupData();
    const backup = { app: "ojt-tracker", version: 1, exportedAt: new Date().toISOString(), ...data };
    return {
      body: JSON.stringify(backup, null, 2),
      filename: exportFileName(["ojt-tracker-backup", toManilaDateString(new Date())], "json"),
      type: "json",
    };
  });
}
