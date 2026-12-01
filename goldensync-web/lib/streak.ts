// WHAT: Study streak counter — consecutive days user opened the app (Asia/Manila calendar).
// HOW: Stores days + lastDateISO in localStorage (gs-study-streak); touchStreak() on activity.
// SCREEN: Flame / "N days" copy in UI. EDIT: streakLabel text. KEEP: manilaTodayISO timezone — matches product locale. RISK: Low (no server data).

/**
 * Study streak — consecutive Manila calendar days with app activity.
 * Client-only (localStorage); no DB.
 *
 * After a miss: first login day → grey; login on a later day → auto gold again.
 */

const STORAGE_KEY = "gs-study-streak";

// WHAT: Raw shape saved in localStorage.
export type StreakState = {
  /** Current consecutive days (at least 1 after first touch today). */
  days: number;
  /** Last active calendar day YYYY-MM-DD (Asia/Manila). */
  lastDateISO: string;
  /**
   * Manila day the broken (grey) state was first shown.
   * Next calendar day after this → auto-restart gold.
   */
  brokenSeenOnISO?: string;
};

// WHAT: Today's date as YYYY-MM-DD in Asia/Manila (used for streak boundaries).
function manilaTodayISO(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function shiftManilaDay(iso: string, deltaDays: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const utc = Date.UTC(y!, m! - 1, d!) + deltaDays * 86_400_000;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(utc));
}

function readRaw(): StreakState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StreakState;
    if (
      typeof parsed?.days !== "number" ||
      typeof parsed?.lastDateISO !== "string"
    ) {
      return null;
    }
    return {
      days: Math.max(0, Math.floor(parsed.days)),
      lastDateISO: parsed.lastDateISO,
      ...(typeof parsed.brokenSeenOnISO === "string"
        ? { brokenSeenOnISO: parsed.brokenSeenOnISO }
        : {}),
    };
  } catch {
    return null;
  }
}

function writeRaw(state: StreakState) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

/** Current streak without mutating (0 if never started or chain broken). */
// WHAT: Read-only streak count — 0 if user skipped a Manila calendar day.
export function getStreakDays(now = new Date()): number {
  const today = manilaTodayISO(now);
  const state = readRaw();
  if (!state || state.days <= 0) return 0;
  if (state.lastDateISO === today) return state.days;
  if (state.lastDateISO === shiftManilaDay(today, -1)) return state.days;
  return 0;
}

/**
 * True when the user had a streak but missed a full calendar day (Manila).
 * First-time users (no storage) are not “broken” — they can start gold.
 */
export function isStreakBroken(now = new Date()): boolean {
  const today = manilaTodayISO(now);
  const state = readRaw();
  if (!state || state.days <= 0) return false;
  if (state.lastDateISO === today) return false;
  if (state.lastDateISO === shiftManilaDay(today, -1)) return false;
  return true;
}

/**
 * Visit sync for the badge:
 * - Live / yesterday → extend (gold)
 * - First day after a miss → grey (mark brokenSeenOnISO)
 * - Later day after grey was shown → auto-restart gold
 */
export function syncStreakOnVisit(now = new Date()): number {
  const today = manilaTodayISO(now);

  if (isStreakBroken(now)) {
    const prev = readRaw();
    const seen = prev?.brokenSeenOnISO;

    /* Already showed grey on an earlier day → auto start a new gold streak. */
    if (seen && seen !== today) {
      return touchStreak(now);
    }

    /* First login after the miss (or same grey day) → stay grey. */
    if (prev) {
      writeRaw({
        days: prev.days,
        lastDateISO: prev.lastDateISO,
        brokenSeenOnISO: today,
      });
    }
    return 0;
  }

  return touchStreak(now);
}

/**
 * Record activity for today. Extends streak if yesterday was active,
 * starts/resets to 1 if new or chain broke, no-ops if already counted today.
 */
// WHAT: Call when user continues or starts a streak. HOW: Compares lastDateISO to today/yesterday.
export function touchStreak(now = new Date()): number {
  const today = manilaTodayISO(now);
  const prev = readRaw();
  if (!prev || prev.days <= 0) {
    writeRaw({ days: 1, lastDateISO: today });
    return 1;
  }
  if (prev.lastDateISO === today) return prev.days;
  if (prev.lastDateISO === shiftManilaDay(today, -1)) {
    const next = { days: prev.days + 1, lastDateISO: today };
    writeRaw(next);
    return next.days;
  }
  /* Broken chain — new streak starts at 1. */
  writeRaw({ days: 1, lastDateISO: today });
  return 1;
}

/** Label for UI — small copy next to the flame. */
// WHAT: "1 day" vs "N days" grammar for display. EDIT: Wording here only. RISK: Low.
export function streakLabel(days: number): string {
  if (days <= 0) return "0 days";
  if (days === 1) return "1 day";
  return `${days} days`;
}
