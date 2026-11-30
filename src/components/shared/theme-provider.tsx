"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import { ThemeColorSync } from "@/components/shared/theme-color-sync";

/** Dark ("Night shift") by default; the header toggle switches to light and remembers it. */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider attribute="class" defaultTheme="dark" enableSystem={false} disableTransitionOnChange>
      <ThemeColorSync />
      {children}
    </NextThemesProvider>
  );
}
