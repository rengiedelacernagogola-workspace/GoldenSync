// WHAT: Restore a soft-deleted subject within the archive window. SCREEN: Undo toast / Account.
// RISK: High — uniqueness and semester cap enforced in service.

/**
 * POST /api/subjects/:id/restore — clear archivedAt when still restorable.
 */

import { unauthenticated, withApi } from "@/lib/http";
import { restoreSubject } from "@/lib/services/archive";

export const POST = withApi(
  { auth: "required", rateLimit: "write" },
  async (ctx) => {
    if (!ctx.userId) throw unauthenticated();
    return restoreSubject(ctx.userId, ctx.params.id);
  },
);
