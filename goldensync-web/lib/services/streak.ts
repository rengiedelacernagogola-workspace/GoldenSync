import "server-only";

// WHAT: Record a qualifying day → ActivityLog + User streak counters.
// HOW: Calendar day in user.timezone; unique (userId, activityDate); offline at clamped to today/yesterday.
// SCREEN: Invisible — called from score / calculator writes. RISK: High — streak SSOT.

import { db } from "@/lib/db";
import {
  calendarDayISO,
  dayISOFromStoredDate,
  DEFAULT_STREAK_TIMEZONE,
  nextStreakCounters,
  shiftCalendarDay,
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

function asDate(value: Date | string | null | undefined): Date | null {
  if (value == null) return null;
  return value instanceof Date ? value : new Date(String(value));
}

function isUniqueActivityConflict(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /unique|duplicate|ActivityLog_userId_activityDate/i.test(msg);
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
 * Never rewinds counters when `at` is before lastActiveDate (stale offline replay).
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
  const lastDate = asDate(user.lastActiveDate);
  const lastISO = lastDate ? dayISOFromStoredDate(lastDate) : null;

  // Stale offline day — do not rewind lastActiveDate / currentStreak.
  if (lastISO != null && dayISO < lastISO) {
    return toStreakDto(user);
  }

  const existing = await db.orm.public.ActivityLog.where({
    userId,
    activityDate,
  }).first();
  if (existing && existing.deletedAt == null) {
    return toStreakDto(user);
  }

  const prev: StreakCounters = {
    currentStreak: user.currentStreak,
    longestStreak: user.longestStreak,
    lastActiveDate: lastDate,
  };
  const next = nextStreakCounters(prev, dayISO);

  try {
    await db.transaction(async (tx) => {
      await tx.orm.public.ActivityLog.create({
        userId,
        activityDate,
        type,
      });
      await tx.orm.public.User.where({ id: userId }).update({
        currentStreak: next.currentStreak,
        longestStreak: next.longestStreak,
        lastActiveDate: next.lastActiveDate,
      });
    });
  } catch (err) {
    // Concurrent same-day write — grades already saved; treat as idempotent.
    if (isUniqueActivityConflict(err)) {
      return getStreakForUser(userId);
    }
    throw err;
  }

  return {
    timezone,
    currentStreak: next.currentStreak,
    longestStreak: next.longestStreak,
    lastActiveDate: next.lastActiveDate!.toISOString(),
  };
}

/**
 * Resolve optional offline queue timestamp.
 * Only today/yesterday in user TZ are trusted; otherwise use server now (blocks streak farming).
 */
export function resolveActivityAt(
  raw: string | null | undefined,
  timeZone: string,
  now = new Date(),
): Date {
  if (!raw || typeof raw !== "string") return now;
  const ms = Date.parse(raw);
  if (!Number.isFinite(ms)) return now;
  if (ms > now.getTime() + 3_600_000) return now;

  const parsed = new Date(ms);
  const tz = timeZone || DEFAULT_STREAK_TIMEZONE;
  const day = calendarDayISO(parsed, tz);
  const today = calendarDayISO(now, tz);
  const yesterday = shiftCalendarDay(today, -1);
  if (day !== today && day !== yesterday) return now;
  return parsed;
}

/** @deprecated Use resolveActivityAt — kept for call-site rename safety. */
export function parseClientActivityAt(
  raw: string | null | undefined,
): Date | null {
  if (!raw || typeof raw !== "string") return null;
  const ms = Date.parse(raw);
  if (!Number.isFinite(ms)) return null;
  return new Date(ms);
}
