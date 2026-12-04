// WHAT: GET /api/attendance/subject/[subjectId] — returns all absences for one subject.
// HOW: Verifies subject ownership for the signed-in user before returning absence dates.
// SCREEN: Powers the subject absence detail modal/sheet on /attendance.
// RISK: High — authenticated student data.

import { unauthenticated, withApi } from "@/lib/http";
import { getSubjectAttendance } from "@/lib/services/attendance";

export const GET = withApi(
  { auth: "required", rateLimit: "read" },
  async (ctx) => {
    if (!ctx.userId) throw unauthenticated();
    const subjectId = String(ctx.params.subjectId ?? "").trim();
    return getSubjectAttendance(ctx.userId, subjectId);
  },
);
