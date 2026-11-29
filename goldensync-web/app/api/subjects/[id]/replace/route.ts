// WHAT: Replace subject row — archive old, create new, copy scores where possible. RISK: High.

/**
 * POST /api/subjects/:id/replace — archive + create + copy scores.
 */

import { unauthenticated, withApi } from "@/lib/http";
import { runIdempotent } from "@/lib/http/idempotency";
import { replaceSubject } from "@/lib/services/replace-subject";
import { replaceSubjectSchema } from "@/lib/validation/replace";

// WHAT: POST — replace flow; idempotency key persist/replay.
export const POST = withApi(
  { auth: "required", body: replaceSubjectSchema, rateLimit: "write" },
  async (ctx) => {
    if (!ctx.userId) throw unauthenticated();
    ctx.log.info("subject_replace", { subjectId: ctx.params.id });
    return runIdempotent({
      userId: ctx.userId,
      request: ctx.request,
      requestId: ctx.requestId,
      route: "POST /api/subjects/:id/replace",
      body: { subjectId: ctx.params.id, ...ctx.body },
      execute: () => replaceSubject(ctx.userId!, ctx.params.id, ctx.body),
    });
  },
);
