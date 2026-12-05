// WHAT: Pure streak day math (timezone calendar + effective display count).
// HOW: en-CA ISO day in IANA TZ; UTC-noon Date for ActivityLog activityDate.
// KEEP: No I/O — used by service + UI. RISK: Medium — wrong TZ breaks cross-device streak.

export const DEFAULT_STREAK_TIMEZONE = "Asia/Manila";

/** YYYY-MM-DD for `date` in `timeZone` (IANA). */
export function calendarDayISO(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** Shift a YYYY-MM-DD calendar key by whole days (UTC arithmetic on the key). */
export function shiftCalendarDay(iso: string, deltaDays: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const utc = Date.UTC(y!, m! - 1, d!) + deltaDays * 86_400_000;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(utc));
}

/** UTC noon Date for a YYYY-MM-DD day key (ActivityLog / lastActiveDate storage). */
export function utcNoonFromDayISO(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1, d!, 12, 0, 0, 0));
}

/** Day key from a stored UTC-noon (or any) Date — use UTC so noon maps back cleanly. */
export function dayISOFromStoredDate(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  return calendarDayISO(date, "UTC");
}

export type StreakCounters = {
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: Date | null;
};

/**
 * Next counters after a new qualifying day (caller already knows the day is new).
 * same day → unchanged; yesterday → +1; else → reset to 1.
 */
export function nextStreakCounters(
  prev: StreakCounters,
  activityDayISO: string,
): StreakCounters {
  const lastISO = prev.lastActiveDate
    ? dayISOFromStoredDate(prev.lastActiveDate)
    : null;
  let current = 1;
  if (lastISO === activityDayISO) {
    current = Math.max(1, prev.currentStreak);
  } else if (lastISO === shiftCalendarDay(activityDayISO, -1)) {
    current = Math.max(1, prev.currentStreak) + 1;
  }
  return {
    currentStreak: current,
    longestStreak: Math.max(prev.longestStreak, current),
    lastActiveDate: utcNoonFromDayISO(activityDayISO),
  };
}

/**
 * Display streak: live if last active was today or yesterday in user TZ; else 0 (broken).
 * Does not mutate stored counters — next qualifying write applies nextStreakCounters.
 */
export function effectiveStreakDays(
  currentStreak: number,
  lastActiveDate: Date | string | null | undefined,
  timeZone: string,
  now = new Date(),
): number {
  if (currentStreak <= 0 || lastActiveDate == null) return 0;
  const today = calendarDayISO(now, timeZone || DEFAULT_STREAK_TIMEZONE);
  const last = dayISOFromStoredDate(lastActiveDate);
  if (last === today || last === shiftCalendarDay(today, -1)) {
    return currentStreak;
  }
  return 0;
}

/** "1 day" / "N days" label. */
export function streakLabel(days: number): string {
  if (days <= 0) return "0 days";
  if (days === 1) return "1 day";
  return `${days} days`;
}
