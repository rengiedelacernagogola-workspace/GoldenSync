// WHAT: Read/write/clear last-fetched API payloads in IndexedDB.
// HOW: put overwrites; get returns null when missing; clear drops one user or all.
// SCREEN: Invisible — powers offline viewing. RISK: Medium — must clear on logout.

import { getOfflineDb } from "@/lib/offline/db";
import { clearSyncCursor } from "@/lib/offline/sync-cursor";

/** Persist a query payload for a signed-in user (overwrite). */
export async function putOfflineCache(
  userId: string,
  key: string,
  data: unknown,
): Promise<void> {
  const db = getOfflineDb();
  if (!db || !userId) return;
  await db.cache.put({
    key,
    userId,
    data,
    updatedAt: Date.now(),
  });
}

/** Load cached payload when the network is unavailable. */
export async function getOfflineCache<T>(
  userId: string,
  key: string,
): Promise<T | null> {
  const db = getOfflineDb();
  if (!db || !userId) return null;
  const row = await db.cache.get(key);
  if (!row || row.userId !== userId) return null;
  return row.data as T;
}

/** Drop cached reads for one user (keep pending queue so reconnect can still flush). */
export async function clearOfflineCacheForUser(userId: string): Promise<void> {
  const db = getOfflineDb();
  if (!db || !userId) return;
  await db.cache.where("userId").equals(userId).delete();
  clearSyncCursor(userId);
}

/** Drop all offline cache + queue rows for one user (logout / account switch). */
export async function clearOfflineForUser(userId: string): Promise<void> {
  const db = getOfflineDb();
  if (!db || !userId) return;
  await db.transaction("rw", db.cache, db.pending, async () => {
    await db.cache.where("userId").equals(userId).delete();
    await db.pending.where("userId").equals(userId).delete();
  });
  clearSyncCursor(userId);
}

/**
 * On sign-out: wipe read cache for privacy; keep pending until next login can replay.
 * Drop other users' rows so a shared device never shows their snapshots.
 */
export async function clearOfflineOnSignOut(
  lastUserId: string | null,
): Promise<void> {
  const db = getOfflineDb();
  if (!db) return;
  if (lastUserId) {
    await clearOfflineCacheForUser(lastUserId);
    // Keep this user's pending mutations; delete everyone else's.
    await db.pending.where("userId").notEqual(lastUserId).delete();
    await db.cache.where("userId").notEqual(lastUserId).delete();
    return;
  }
  await db.cache.clear();
  clearSyncCursor();
}

/** Wipe entire offline DB (shared device hard clear / different account). */
export async function clearAllOfflineData(): Promise<void> {
  const db = getOfflineDb();
  if (!db) return;
  await db.transaction("rw", db.cache, db.pending, async () => {
    await db.cache.clear();
    await db.pending.clear();
  });
  clearSyncCursor();
}
