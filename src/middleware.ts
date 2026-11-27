import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

// Protects every route except the ones excluded by the matcher below.
// The login page itself is allowed by the `authorized` callback.
export const { auth: middleware } = NextAuth(authConfig);

export const config = {
  matcher: ["/((?!api/auth|_next/static|_next/image|favicon.ico|.*\\.(?:png|svg|ico|webmanifest)$).*)"],
};
