// WHAT: Gates all /dev/* tooling off Vercel Production and local `next start`.
// HOW: Preview (VERCEL_ENV=preview) stays available for QA; production → 404.
// KEEP: Do not link /dev from product nav. RISK: Medium — internal surfaces only.

import { notFound } from "next/navigation";

/**
 * /dev layout — F-05 / FT-D06.
 * Allows local `next dev` and Vercel Preview; blocks Production and plain prod NODE_ENV.
 */
export default function DevSegmentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const vercelEnv = process.env.VERCEL_ENV;
  if (vercelEnv === "production") {
    notFound();
  }
  // Local `next start` has NODE_ENV=production and no VERCEL_ENV.
  if (process.env.NODE_ENV === "production" && vercelEnv == null) {
    notFound();
  }
  return children;
}
