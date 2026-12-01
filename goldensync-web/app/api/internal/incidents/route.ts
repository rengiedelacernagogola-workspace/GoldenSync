/**
 * POST /api/internal/incidents — insert-only security incident (cron/ops secret).
 * Auth: Authorization Bearer CRON_SECRET (same as purge cron).
 */

import { z } from "zod";

import { assertCronAuthorized } from "@/lib/http/cron-auth";
import { withApi } from "@/lib/http";
import { createSecurityIncident } from "@/lib/services/incidents";

const createIncidentSchema = z.object({
  title: z.string().trim().min(1).max(200),
  summary: z.string().trim().min(1).max(4000),
  status: z.string().trim().min(1).max(64).optional(),
  evidenceNote: z.string().trim().max(4000).nullable().optional(),
  reportedAt: z.string().datetime().nullable().optional(),
  metadata: z.record(z.string(), z.unknown()).nullable().optional(),
});

const handlePost = withApi(
  { auth: "none", body: createIncidentSchema, rateLimit: "write" },
  async (ctx) => {
    ctx.log.info("security_incident_create");
    return createSecurityIncident({
      title: ctx.body.title,
      summary: ctx.body.summary,
      status: ctx.body.status,
      evidenceNote: ctx.body.evidenceNote,
      reportedAt: ctx.body.reportedAt
        ? new Date(ctx.body.reportedAt)
        : null,
      metadata: ctx.body.metadata ?? null,
    });
  },
);

/** Cron auth before body parse / withApi work. */
export async function POST(
  request: Request,
  routeCtx: { params: Promise<Record<string, string>> },
) {
  assertCronAuthorized(request);
  return handlePost(request, routeCtx);
}
