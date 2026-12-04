// WHAT: POST /api/attendance/records — logs a new student self-tracked attendance entry.
// HOW: Validates body with Zod, runs idempotently, and inserts into AttendanceRecord.
// SCREEN: Triggered by the Log Attendance modal on /attendance.
// RISK: High — authenticated database write.

import { unauthenticated, withApi } from "@/lib/http";
import { runIdempotent } from "@/lib/http/idempotency";
import {
  createAttendanceRecord,
  getAttendanceRecords,
} from "@/lib/services/attendance";
import { createAttendanceRecordSchema } from "@/lib/validation/attendance";

export const GET = withApi(
  { auth: "required", rateLimit: "read" },
  async (ctx) => {
    if (!ctx.userId) throw unauthenticated();
    const semester =
      new URL(ctx.request.url).searchParams.get("semester") ?? undefined;
    return getAttendanceRecords(ctx.userId, semester);
  },
);

export const POST = withApi(
  { auth: "required", body: createAttendanceRecordSchema, rateLimit: "write" },
  async (ctx) => {
    if (!ctx.userId) throw unauthenticated();
    return runIdempotent({
      userId: ctx.userId,
      request: ctx.request,
      requestId: ctx.requestId,
      route: "POST /api/attendance/records",
      body: ctx.body,
      execute: () => createAttendanceRecord(ctx.userId!, ctx.body),
    });
  },
);
