// WHAT: Computed in-app reminders (dues + next class) for the signed-in user.
// SCREEN: Notifications menu Upcoming section.
// KEEP: Read-only — does not write ActivityEvent rows.
// RISK: Medium — multi-subject reads.

/**
 * GET /api/me/reminders — upcoming dues and class.
 */

import { listRemindersForUser } from "@/lib/services/reminders";
import { unauthenticated, withApi } from "@/lib/http";

export const GET = withApi(
  { auth: "required", rateLimit: "read" },
  async (ctx) => {
    if (!ctx.userId) throw unauthenticated();
    ctx.log.info("me_reminders_get");
    return listRemindersForUser(ctx.userId);
  },
);
