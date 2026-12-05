// WHAT: Web app manifest for installable PWA (GoldenSync).
// HOW: Next.js serves as /manifest.webmanifest from this module.
// SCREEN: Browser install UI; standalone display.
// EDIT: theme_color / background_color from brand emerald (#003300).
// KEEP: icons 192/512 + maskable under public/icons. RISK: Low.

import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "GoldenSync",
    short_name: "GoldenSync",
    description: "Personal semester, subject, and grade tracker",
    start_url: "/dashboard",
    display: "standalone",
    orientation: "any",
    background_color: "#003300",
    theme_color: "#003300",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512-maskable.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
