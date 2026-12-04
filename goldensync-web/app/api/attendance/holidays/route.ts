// WHAT: GET /api/attendance/holidays — returns upcoming PH holidays within 90 days.
// HOW: Reads optional ?from=YYYY-MM-DD and ?limit=5 query params and filters PH_HOLIDAYS.
// SCREEN: Powers the Upcoming Holidays Banner on /attendance.
// RISK: Low — read-only public holiday schedule.

import { getUpcomingHolidays } from "@/lib/domain/holidays-ph";
import { withApi } from "@/lib/http";
import { ISO_DATE_RE } from "@/lib/validation/attendance";

export const GET = withApi(
  { auth: "optional", rateLimit: "read" },
  async (ctx) => {
    const url = new URL(ctx.request.url);
    const rawFrom = url.searchParams.get("from")?.trim() || undefined;
    const from = rawFrom && ISO_DATE_RE.test(rawFrom) ? rawFrom : undefined;
    const rawLimit = Number(url.searchParams.get("limit") ?? "5");
    const limit = Number.isFinite(rawLimit) ? rawLimit : 5;
    return getUpcomingHolidays({ from, limit });
  },
);
