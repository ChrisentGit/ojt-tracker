import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";

/** The single Settings row, or null before the setup wizard has run. Cached per request. */
export const getSettings = cache(() => db.settings.findUnique({ where: { id: 1 } }));
