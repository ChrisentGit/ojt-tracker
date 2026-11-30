"use client";

import { useTheme } from "next-themes";
import { useEffect } from "react";

/** Same values as `--background` in globals.css. */
const THEME_COLORS = { dark: "#0e0f0c", light: "#f4f5ef" } as const;

/**
 * Keeps the phone's status bar / browser chrome (`<meta name="theme-color">`) the same color
 * as the app. The app picks its own theme (dark by default, the header toggle switches it),
 * so a `prefers-color-scheme` media query on the meta tag would be wrong half the time.
 */
export function ThemeColorSync() {
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    const color = resolvedTheme === "light" ? THEME_COLORS.light : THEME_COLORS.dark;
    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "theme-color";
      document.head.append(meta);
    }
    meta.content = color;
  }, [resolvedTheme]);

  return null;
}
