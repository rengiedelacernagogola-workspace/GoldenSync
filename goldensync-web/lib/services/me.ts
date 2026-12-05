import "server-only";

// WHAT: Load the app’s User row for the signed-in Clerk user.
// HOW: Single db.orm.public.User query by id; 404 if missing.
// SCREEN: GET /api/me bootstrap for client profile.
// EDIT: Selected columns list — avoid leaking internal fields.
// KEEP: User row must exist (webhook/sync ensures).
// RISK: High — authentication boundary; only return self.

/**
 * meService — current local user profile for GET /api/me.
 */

import { db } from "@/lib/db";
import { DEFAULT_STREAK_TIMEZONE } from "@/lib/domain/streak";
import { notFound } from "@/lib/http/errors";

/** Load the signed-in user's local row (must already be ensured). */
export async function getMe(userId: string) {
  const user = await db.orm.public.User.where({ id: userId })
    .select(
      "id",
      "clerkUserId",
      "email",
      "name",
      "consentAt",
      "consentNoticeVersion",
      "consentWithdrawnAt",
      "ageBand",
      "optionalUpdatesAt",
      "timezone",
      "currentStreak",
      "longestStreak",
      "lastActiveDate",
      "createdAt",
    )
    .first();

  if (!user) throw notFound();

  const lastActiveDate =
    user.lastActiveDate == null
      ? null
      : user.lastActiveDate instanceof Date
        ? user.lastActiveDate.toISOString()
        : String(user.lastActiveDate);

  return {
    id: user.id,
    clerkUserId: user.clerkUserId,
    email: user.email,
    name: user.name,
    consentAt: user.consentAt,
    consentNoticeVersion: user.consentNoticeVersion,
    consentWithdrawnAt: user.consentWithdrawnAt,
    ageBand: user.ageBand,
    optionalUpdatesAt: user.optionalUpdatesAt,
    timezone: user.timezone || DEFAULT_STREAK_TIMEZONE,
    currentStreak: user.currentStreak,
    longestStreak: user.longestStreak,
    lastActiveDate,
    createdAt: user.createdAt,
  };
}
