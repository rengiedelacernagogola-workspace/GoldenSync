// WHAT: GET /api/attendance/day?date=YYYY-MM-DD — returns all logged classes for one date.
// HOW: Validates ?date=YYYY-MM-DD and returns X/Y present summary + individual records.
// SCREEN: Powers the Last Absent detail modal on /attendance.
// RISK: High — authenticated student data.

import { AppError, unauthenticated, withApi } from "@/lib/http";
import { getAttendanceDay } from "@/lib/services/attendance";
import { ISO_DATE_RE } from "@/lib/validation/attendance";

export const GET = withApi(
  { auth: "required", rateLimit: "read" },
  async (ctx) => {
    if (!ctx.userId) throw unauthenticated();
    const url = new URL(ctx.request.url);
    const date = url.searchParams.get("date")?.trim() ?? "";
    if (!ISO_DATE_RE.test(date)) {
      throw new AppError(
        "VALIDATION_FAILED",
        "Query parameter 'date' must be YYYY-MM-DD.",
      );
    }
    return getAttendanceDay(ctx.userId, date);
  },
);
