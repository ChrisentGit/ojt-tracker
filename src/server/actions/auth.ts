"use server";

import { AuthError } from "next-auth";
import type { ActionResult } from "@/lib/action-result";
import { requireAuth, signIn, signOut } from "@/lib/auth";
import { loginSchema } from "@/lib/validations/auth";

const INVALID_LOGIN = "Invalid email or password";

/**
 * The one action that can't require a session: it creates it.
 * On success, signIn() redirects to "/" (Next.js handles that redirect).
 */
export async function login(input: unknown): Promise<ActionResult<null>> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: INVALID_LOGIN };

  try {
    await signIn("credentials", { ...parsed.data, redirectTo: "/" });
    return { ok: true, data: null };
  } catch (error) {
    if (error instanceof AuthError) return { ok: false, error: INVALID_LOGIN };
    throw error; // the success redirect is thrown as a special error; let Next.js handle it
  }
}

export async function logout(): Promise<void> {
  await requireAuth();
  await signOut({ redirectTo: "/login" });
}
