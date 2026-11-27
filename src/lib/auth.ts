import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { redirect } from "next/navigation";
import { authConfig } from "@/auth.config";
import { verifyCredentials } from "@/lib/auth-credentials";
import { loginSchema } from "@/lib/validations/auth";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(raw) {
        const parsed = loginSchema.safeParse(raw);
        if (!parsed.success) return null;

        const ok = await verifyCredentials(parsed.data, {
          email: process.env.AUTH_EMAIL,
          passwordHash: process.env.AUTH_PASSWORD_HASH,
        });
        // Single user: there's no user table, so the id is a constant.
        return ok ? { id: "me", email: parsed.data.email } : null;
      },
    }),
  ],
});

/**
 * Session check for server actions and pages. Redirects to /login when there is
 * no session (redirect() is handled by Next.js, so nothing raw reaches the client).
 */
export async function requireAuth() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return session;
}
