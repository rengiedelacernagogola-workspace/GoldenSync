// WHAT: GET /api/contributions/heatmap — returns daily attendance contribution counts for a date range.
// HOW: Validates ?from=YYYY-MM-DD and ?to=YYYY-MM-DD, aggregates AttendanceRecord for the signed-in user.
// SCREEN: Powers the GitHub-style ContributionGraph heatmap on /attendance.
// KEEP: Response shape is `{ data: { "YYYY-MM-DD": count } }` with zero days omitted. RISK: High.

import { NextResponse } from "next/server";

import { AppError, unauthenticated, withApi } from "@/lib/http";
import { getAttendanceHeatmap } from "@/lib/services/attendance";
import { ISO_DATE_RE } from "@/lib/validation/attendance";

export const GET = withApi(
  { auth: "required", rateLimit: "read" },
  async (ctx) => {
    if (!ctx.userId) throw unauthenticated();
    const url = new URL(ctx.request.url);
    const from = url.searchParams.get("from")?.trim() ?? "";
    const to = url.searchParams.get("to")?.trim() ?? "";

    if (!ISO_DATE_RE.test(from) || !ISO_DATE_RE.test(to)) {
      throw new AppError(
        "VALIDATION_FAILED",
        "Query parameters 'from' and 'to' must be YYYY-MM-DD.",
      );
    }

    const data = await getAttendanceHeatmap(ctx.userId, from, to);
    const res = NextResponse.json({ data });
    res.headers.set("Cache-Control", "private, max-age=300");
    return res;
  },
);
