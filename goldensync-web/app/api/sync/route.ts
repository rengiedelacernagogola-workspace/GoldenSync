// WHAT: GET /api/sync?since=<ISO> — owned delta (changed + soft-deleted).
// HOW: Auth required; returns serverTime for next cursor. RISK: High — data export.

import { unauthenticated, withApi } from "@/lib/http";
import { getSyncDeltaForUser } from "@/lib/services/sync";

export const GET = withApi({ auth: "required", rateLimit: "read" }, async (ctx) => {
  if (!ctx.userId) throw unauthenticated();
  const url = new URL(ctx.request.url);
  const since = url.searchParams.get("since");
  return getSyncDeltaForUser(ctx.userId, since);
});
