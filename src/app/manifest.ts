import type { MetadataRoute } from "next";

// Served at /manifest.webmanifest and linked from every page. The middleware matcher lets
// .webmanifest and .png through, so the phone can read it before logging in.
// No service worker: the app is installable but needs a connection (decided for Sprint 8).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "OJT Tracker",
    short_name: "OJT",
    description: "Personal OJT hours, daily logs, and weekly reports",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    // Dark is the app's default theme, so the splash screen and title bar match it.
    background_color: "#0e0f0c",
    theme_color: "#0e0f0c",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
