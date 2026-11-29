// WHAT: Archived subjects list for Account history section. SCREEN: Account page.
// RISK: Medium — owner-scoped list only.

/**
 * GET /api/me/archived-subjects — archived subjects history for Account.
 */

import { unauthenticated, withApi } from "@/lib/http";
import { listArchivedSubjectsForUser } from "@/lib/queries/subjects";

export const GET = withApi(
  { auth: "required", rateLimit: "read" },
  async (ctx) => {
    if (!ctx.userId) throw unauthenticated();
    return listArchivedSubjectsForUser(ctx.userId);
  },
);
