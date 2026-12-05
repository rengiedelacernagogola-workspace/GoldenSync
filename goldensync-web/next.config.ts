// WHAT: Next.js build/runtime settings — redirects, standalone output, packages, Serwist PWA.
// EDIT: redirects() for old URL paths; env GOLDENSYNC_STANDALONE=1 for Docker trace layout.
// KEEP: serverExternalPackages for pdf/canvas/prisma — build breaks if removed wrongly. RISK: High — deployment.

import withSerwistInit from "@serwist/next";
import type { NextConfig } from "next";

const withSerwist = withSerwistInit({
  swSrc: "app/sw.ts",
  swDest: "public/sw.js",
  // Dev HMR + SW fight; enable with SERWIST_DEV=1 if you need to test install locally.
  disable:
    process.env.NODE_ENV === "development" &&
    process.env.SERWIST_DEV !== "1",
  additionalPrecacheEntries: [
    { url: "/~offline", revision: "gs-offline-1" },
  ],
});

const nextConfig: NextConfig = {
  /**
   * Standalone tracing uses filesystem junctions (breaks on FAT32 USB).
   * Enable with GOLDENSYNC_STANDALONE=1 (Docker/CI sets this). Vercel ignores it.
   */
  ...(process.env.GOLDENSYNC_STANDALONE === "1"
    ? { output: "standalone" as const }
    : {}),
  /** Old Proto auth URLs → Clerk (CDEC-016). */
  async redirects() {
    return [
      { source: "/login", destination: "/sign-in", permanent: true },
      { source: "/register", destination: "/sign-up", permanent: true },
      {
        source: "/forgot-password",
        destination: "/sign-in",
        permanent: true,
      },
      {
        source: "/reset-password",
        destination: "/sign-in",
        permanent: true,
      },
      { source: "/verify", destination: "/sign-in", permanent: true },
      {
        source: "/subjects/:subjectId/grading",
        destination: "/grading-system?subject=:subjectId",
        permanent: false,
      },
      {
        source: "/subjects/:subjectId/assessments",
        destination: "/calculator?subject=:subjectId",
        permanent: false,
      },
      {
        source: "/subjects/:subjectId/policies",
        destination: "/subjects/:subjectId/faculty",
        permanent: false,
      },
      {
        source: "/subjects/:subjectId/this-week",
        destination: "/my-schedule",
        permanent: false,
      },
      {
        source: "/subjects/:subjectId/plan",
        destination: "/subjects/:subjectId/checklist-plan",
        permanent: false,
      },
      {
        source: "/subjects/:subjectId/checklist",
        destination: "/subjects/:subjectId/checklist-plan",
        permanent: false,
      },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  /**
   * Browser hardening (Phase 4 F-01).
   * CSP is Report-Only first so Clerk/Blob are not blocked while violations are observed.
   */
  async headers() {
    const cspReportOnly = [
      "default-src 'self'",
      "base-uri 'self'",
      "frame-ancestors 'none'",
      "object-src 'none'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data: https:",
      "style-src 'self' 'unsafe-inline' https:",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https:",
      "connect-src 'self' https: wss:",
      "frame-src 'self' https:",
      "worker-src 'self' blob:",
      "form-action 'self' https:",
    ].join("; ");

    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Content-Security-Policy-Report-Only",
            value: cspReportOnly,
          },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ],
      },
    ];
  },
  serverExternalPackages: [
    "pg",
    "postgres",
    "@prisma/orm-postgres",
    "@prisma/orm-framework",
    /** pdf-parse/pdfjs break under webpack ESM interop (Object.defineProperty). */
    "pdf-parse",
    "pdfjs-dist",
    /** Native canvas polyfill for DOMMatrix on Vercel Node. */
    "@napi-rs/canvas",
  ],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withSerwist(nextConfig);
