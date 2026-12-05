// WHAT: Compatibility re-exports — streak SSOT is server (User + ActivityLog).
// HOW: Domain helpers in lib/domain/streak.ts; badge reads /api/me via useLiveData.
// KEEP: streakLabel / touch stubs for any leftover imports. RISK: Low.

export {
  calendarDayISO as manilaTodayISO,
  effectiveStreakDays as getStreakDays,
  streakLabel,
  shiftCalendarDay,
} from "@/lib/domain/streak";

/** @deprecated Server SSOT — no-op; saving a score records the day. */
export function touchStreak(_now = new Date()): number {
  void _now;
  return 0;
}

/** @deprecated Server SSOT — no-op; badge uses effectiveStreakDays from /api/me. */
export function syncStreakOnVisit(_now = new Date()): number {
  void _now;
  return 0;
}

/** @deprecated Prefer effectiveStreakDays === 0 with a prior longestStreak. */
export function isStreakBroken(_now = new Date()): boolean {
  void _now;
  return false;
}
