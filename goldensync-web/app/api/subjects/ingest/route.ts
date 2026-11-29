// WHAT: Start async PDF syllabus parse job after Blob upload. HOW: Returns 202 + job row.

/**
 * POST /api/subjects/ingest — enqueue syllabus parse (202).
 */

import { unauthenticated, withApi } from "@/lib/http";
import { runIdempotent } from "@/lib/http/idempotency";
import { enqueueIngest } from "@/lib/services/ingest";
import { enqueueIngestSchema } from "@/lib/validation/ingest";

// WHAT: POST — enqueue ingest from blob pathname (202) with idempotent replay.
export const POST = withApi(
  { auth: "required", body: enqueueIngestSchema, rateLimit: "write" },
  async (ctx) => {
    if (!ctx.userId) throw unauthenticated();
    ctx.log.info("ingest_enqueue");
    return runIdempotent({
      userId: ctx.userId,
      request: ctx.request,
      requestId: ctx.requestId,
      route: "POST /api/subjects/ingest",
      body: ctx.body,
      status: 202,
      execute: () => enqueueIngest(ctx.userId!, ctx.body),
    });
  },
);
