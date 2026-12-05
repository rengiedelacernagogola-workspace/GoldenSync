// WHAT: GET /api/contributions/heatmap — returns daily GoldenSync activity contribution counts.
// HOW: Validates ?from=&to= YYYY-MM-DD, optional timezone; aggregates ActivityEvent for the signed-in user.
// SCREEN: Powers the GitHub-style ContributionGraph heatmap on /attendance.
// KEEP: Response shape is `{ data: { "YYYY-MM-DD": count } }` with zero days omitted. RISK: High.

import { NextResponse } from "next/server";

import { AppError, unauthenticated, withApi } from "@/lib/http";
import { getContributionHeatmap } from "@/lib/services/activity";
import { ISO_DATE_RE } from "@/lib/validation/attendance";

export const GET = withApi(
  { auth: "required", rateLimit: "read" },
  async (ctx) => {
    if (!ctx.userId) throw unauthenticated();
    const url = new URL(ctx.request.url);
    const from = url.searchParams.get("from")?.trim() ?? "";
    const to = url.searchParams.get("to")?.trim() ?? "";
    const timezone = url.searchParams.get("timezone")?.trim() || "UTC";

    if (!ISO_DATE_RE.test(from) || !ISO_DATE_RE.test(to)) {
      throw new AppError(
        "VALIDATION_FAILED",
        "Query parameters 'from' and 'to' must be YYYY-MM-DD.",
      );
    }

    const data = await getContributionHeatmap(
      ctx.userId,
      from,
      to,
      timezone,
    );
    const res = NextResponse.json({ data });
    res.headers.set("Cache-Control", "private, max-age=300");
    return res;
  },
);
