// WHAT: Soft-archived semesters for Account → Recently deleted (view-only).
// SCREEN: Account page archived semester rows.
// RISK: Medium — owner-scoped list only.

/**
 * GET /api/me/archived-semesters — archived semester history for Account.
 */

import { unauthenticated, withApi } from "@/lib/http";
import { listArchivedSemestersForUser } from "@/lib/queries/semesters";

export const GET = withApi(
  { auth: "required", rateLimit: "read" },
  async (ctx) => {
    if (!ctx.userId) throw unauthenticated();
    return listArchivedSemestersForUser(ctx.userId);
  },
);
