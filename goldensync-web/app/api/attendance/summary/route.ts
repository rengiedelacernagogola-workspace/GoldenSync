// WHAT: GET /api/attendance/summary — returns the signed-in student's attendance overview.
// HOW: Requires Clerk login; aggregates last_absent, last_attended, total_absences, and by_subject.
// SCREEN: Powers /attendance main cards.
// RISK: High — authenticated student data.

import { unauthenticated, withApi } from "@/lib/http";
import { getAttendanceSummary } from "@/lib/services/attendance";

export const GET = withApi(
  { auth: "required", rateLimit: "read" },
  async (ctx) => {
    if (!ctx.userId) throw unauthenticated();
    const url = new URL(ctx.request.url);
    const subjectId = url.searchParams.get("subjectId")?.trim() || undefined;
    const month = url.searchParams.get("month")?.trim() || undefined;
    return getAttendanceSummary(ctx.userId, { subjectId, month });
  },
);
