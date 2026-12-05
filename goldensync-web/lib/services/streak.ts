import "server-only";

// WHAT: Record a qualifying day → ActivityLog + User streak counters.
// HOW: Calendar day in user.timezone; unique (userId, activityDate); optional at for offline.
// SCREEN: Invisible — called from score / calculator writes. RISK: High — streak SSOT.

import { db } from "@/lib/db";
import {
  calendarDayISO,
  DEFAULT_STREAK_TIMEZONE,
  nextStreakCounters,
  utcNoonFromDayISO,
  type StreakCounters,
} from "@/lib/domain/streak";

export type StreakDto = {
  timezone: string;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
};

function toStreakDto(row: {
  timezone: string;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: Date | string | null;
}): StreakDto {
  const last =
    row.lastActiveDate == null
      ? null
      : row.lastActiveDate instanceof Date
        ? row.lastActiveDate.toISOString()
        : String(row.lastActiveDate);
  return {
    timezone: row.timezone || DEFAULT_STREAK_TIMEZONE,
    currentStreak: row.currentStreak,
    longestStreak: row.longestStreak,
    lastActiveDate: last,
  };
}

/** Current streak fields for /api/me and /api/sync. */
export async function getStreakForUser(userId: string): Promise<StreakDto> {
  const user = await db.orm.public.User.where({ id: userId })
    .select(
      "timezone",
      "currentStreak",
      "longestStreak",
      "lastActiveDate",
    )
    .first();
  if (!user) {
    return {
      timezone: DEFAULT_STREAK_TIMEZONE,
      currentStreak: 0,
      longestStreak: 0,
      lastActiveDate: null,
    };
  }
  return toStreakDto(user);
}

/**
 * Log qualifying activity for `at` (default now). Idempotent same calendar day.
 * type: e.g. "score".
 */
export async function recordQualifyingActivity(
  userId: string,
  type: string,
  at: Date = new Date(),
): Promise<StreakDto> {
  const user = await db.orm.public.User.where({ id: userId }).first();
  if (!user) {
    return {
      timezone: DEFAULT_STREAK_TIMEZONE,
      currentStreak: 0,
      longestStreak: 0,
      lastActiveDate: null,
    };
  }

  const timezone = user.timezone || DEFAULT_STREAK_TIMEZONE;
  const dayISO = calendarDayISO(at, timezone);
  const activityDate = utcNoonFromDayISO(dayISO);

  const logs = await db.orm.public.ActivityLog.where({ userId }).all();
  const existing = logs.find((row) => {
    if (row.deletedAt != null) return false;
    const stored =
      row.activityDate instanceof Date
        ? row.activityDate
        : new Date(String(row.activityDate));
    return stored.getTime() === activityDate.getTime();
  });
  if (existing) {
    return toStreakDto(user);
  }

  const prev: StreakCounters = {
    currentStreak: user.currentStreak,
    longestStreak: user.longestStreak,
    lastActiveDate:
      user.lastActiveDate == null
        ? null
        : user.lastActiveDate instanceof Date
          ? user.lastActiveDate
          : new Date(String(user.lastActiveDate)),
  };
  const next = nextStreakCounters(prev, dayISO);

  await db.orm.public.ActivityLog.create({
    userId,
    activityDate,
    type,
  });
  await db.orm.public.User.where({ id: userId }).update({
    currentStreak: next.currentStreak,
    longestStreak: next.longestStreak,
    lastActiveDate: next.lastActiveDate,
  });

  return {
    timezone,
    currentStreak: next.currentStreak,
    longestStreak: next.longestStreak,
    lastActiveDate: next.lastActiveDate!.toISOString(),
  };
}

/** Parse optional client ISO timestamp for offline queue day assignment. */
export function parseClientActivityAt(
  raw: string | null | undefined,
): Date | null {
  if (!raw || typeof raw !== "string") return null;
  const ms = Date.parse(raw);
  if (!Number.isFinite(ms)) return null;
  // Reject absurd future (>1 day) or ancient stamps — use server now instead.
  const now = Date.now();
  if (ms > now + 86_400_000 || ms < now - 30 * 86_400_000) return null;
  return new Date(ms);
}
