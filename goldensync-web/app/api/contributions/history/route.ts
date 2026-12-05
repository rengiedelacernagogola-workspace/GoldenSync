// WHAT: GET /api/contributions/history — activity rows for a local date range (contribution info panel).
// HOW: Validates ?from=&to= YYYY-MM-DD and optional timezone; returns ActivityDto[] newest first.
// SCREEN: See Contribution Information dialog on /attendance heatmap.
// KEEP: Does not use the bell feed MAX_FEED cap. RISK: High.

import { NextResponse } from "next/server";

import { AppError, unauthenticated, withApi } from "@/lib/http";
import { listContributionActivities } from "@/lib/services/activity";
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
    if (from > to) {
      throw new AppError(
        "VALIDATION_FAILED",
        "Query parameter 'from' must be on or before 'to'.",
      );
    }

    const data = await listContributionActivities(
      ctx.userId,
      from,
      to,
      timezone,
    );
    const res = NextResponse.json({ data });
    res.headers.set("Cache-Control", "private, max-age=60");
    return res;
  },
);
