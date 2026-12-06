// WHAT: Persist last /api/sync serverTime per local user (sync cursor only).
// HOW: sessionStorage — not user data SSOT; cleared on logout with offline wipe.
// RISK: Low.

const PREFIX = "gs:lastSyncAt:";

export function readSyncCursor(userId: string): string | null {
  if (typeof window === "undefined" || !userId) return null;
  try {
    return window.sessionStorage.getItem(PREFIX + userId);
  } catch {
    return null;
  }
}

export function writeSyncCursor(userId: string, serverTime: string): void {
  if (typeof window === "undefined" || !userId) return;
  try {
    window.sessionStorage.setItem(PREFIX + userId, serverTime);
  } catch {
    /* ignore quota / private mode */
  }
}

export function clearSyncCursor(userId?: string): void {
  if (typeof window === "undefined") return;
  try {
    if (userId) {
      window.sessionStorage.removeItem(PREFIX + userId);
      return;
    }
    const keys: string[] = [];
    for (let i = 0; i < window.sessionStorage.length; i++) {
      const k = window.sessionStorage.key(i);
      if (k?.startsWith(PREFIX)) keys.push(k);
    }
    for (const k of keys) window.sessionStorage.removeItem(k);
  } catch {
    /* ignore */
  }
}
