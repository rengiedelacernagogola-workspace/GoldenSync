// WHAT: DELETE /api/attendance/events/[id] — soft-deletes a student-tracked event.
// HOW: Authenticated via withApi; verifies ownership via userId.
// SCREEN: Triggered from the Event Tracker card on /attendance.
// RISK: High — authenticated database write.

import { unauthenticated, withApi } from "@/lib/http";
import { deleteAttendanceEvent } from "@/lib/services/attendance-events";

export const DELETE = withApi<{ id: string }>(
  { auth: "required", rateLimit: "write" },
  async (ctx) => {
    if (!ctx.userId) throw unauthenticated();
    return deleteAttendanceEvent(ctx.userId, ctx.params.id);
  },
);
