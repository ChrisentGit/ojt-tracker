import type { NextAuthConfig } from "next-auth";

/**
 * Edge-safe part of the auth config, shared by middleware and `src/lib/auth.ts`.
 * The Credentials provider (bcrypt) is added in `src/lib/auth.ts` only.
 */
export const authConfig = {
  pages: { signIn: "/login" },
  session: { strategy: "jwt" },
  trustHost: true,
  providers: [],
  callbacks: {
    authorized({ auth, request }) {
      const isLoggedIn = Boolean(auth?.user);
      const isLoginPage = request.nextUrl.pathname.startsWith("/login");

      if (isLoginPage) {
        // Already logged in → skip the login page.
        return isLoggedIn ? Response.redirect(new URL("/", request.nextUrl)) : true;
      }
      // false → NextAuth redirects to pages.signIn (/login).
      return isLoggedIn;
    },
  },
} satisfies NextAuthConfig;
