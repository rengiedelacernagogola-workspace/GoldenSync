// WHAT: User's semesters — list (GET) or create new semester (POST).
// SCREEN: Semester picker and create-semester dialog. RISK: High — owns academic structure.

/**
 * GET/POST /api/semesters — list and create (architecture Appendix B).
 */

import { unauthenticated, withApi } from "@/lib/http";
import { runIdempotent } from "@/lib/http/idempotency";
import {
  createSemester,
  listSemestersForUser,
} from "@/lib/services/semesters";
import { createSemesterSchema } from "@/lib/validation/semester";

// WHAT: GET — all semesters for signed-in user.
export const GET = withApi({ auth: "required", rateLimit: "read" }, async (ctx) => {
  if (!ctx.userId) throw unauthenticated();
  return listSemestersForUser(ctx.userId);
});

// WHAT: POST — create semester; requires idempotency key header + persist/replay.
export const POST = withApi(
  { auth: "required", body: createSemesterSchema, rateLimit: "write" },
  async (ctx) => {
    if (!ctx.userId) throw unauthenticated();
    ctx.log.info("semester_create");
    return runIdempotent({
      userId: ctx.userId,
      request: ctx.request,
      requestId: ctx.requestId,
      route: "POST /api/semesters",
      body: ctx.body,
      execute: () => createSemester(ctx.userId!, ctx.body),
    });
  },
);
