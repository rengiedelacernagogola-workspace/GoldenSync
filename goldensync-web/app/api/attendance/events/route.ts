// WHAT: GET & POST /api/attendance/events — list and create student-tracked events.
// HOW: Authenticated via withApi; POST uses idempotency + Zod validation.
// SCREEN: Powers the Event Tracker card and floating glass modal on /attendance.
// RISK: High — authenticated database reads/writes.

import { unauthenticated, withApi } from "@/lib/http";
import { runIdempotent } from "@/lib/http/idempotency";
import {
  createAttendanceEvent,
  listAttendanceEvents,
} from "@/lib/services/attendance-events";
import { createAttendanceEventSchema } from "@/lib/validation/attendance-events";

export const GET = withApi(
  { auth: "required", rateLimit: "read" },
  async (ctx) => {
    if (!ctx.userId) throw unauthenticated();
    return listAttendanceEvents(ctx.userId);
  },
);

export const POST = withApi(
  { auth: "required", body: createAttendanceEventSchema, rateLimit: "write" },
  async (ctx) => {
    if (!ctx.userId) throw unauthenticated();
    return runIdempotent({
      userId: ctx.userId,
      request: ctx.request,
      requestId: ctx.requestId,
      route: "POST /api/attendance/events",
      body: ctx.body,
      execute: () => createAttendanceEvent(ctx.userId!, ctx.body),
    });
  },
);
