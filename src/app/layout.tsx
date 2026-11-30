import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/shared/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// The manifest (app/manifest.ts) and icons (app/icon.png, app/apple-icon.png) are linked
// automatically by Next's file conventions. Regenerate the PNGs with `npm run icons`.
export const metadata: Metadata = {
  title: "OJT Tracker",
  description: "Personal OJT hours, daily logs, and weekly reports",
  applicationName: "OJT Tracker",
  // iPhone "Add to Home Screen": open full-screen. The page draws under the status bar;
  // the header, login and setup pages pad themselves with env(safe-area-inset-top).
  appleWebApp: { capable: true, title: "OJT Tracker", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Needed for env(safe-area-inset-*) to be non-zero on notched phones.
  viewportFit: "cover",
  // Dark default; ThemeColorSync switches it when the light theme is on.
  themeColor: "#0e0f0c",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // next-themes sets the theme class on <html> before hydration.
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <body className="min-h-dvh antialiased">
        <ThemeProvider>
          {children}
          <Toaster position="top-center" richColors />
        </ThemeProvider>
      </body>
    </html>
  );
}
