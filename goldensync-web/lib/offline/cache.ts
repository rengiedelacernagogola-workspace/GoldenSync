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

/** Wipe entire offline DB (shared device hard clear). */
export async function clearAllOfflineData(): Promise<void> {
  const db = getOfflineDb();
  if (!db) return;
  await db.transaction("rw", db.cache, db.pending, async () => {
    await db.cache.clear();
    await db.pending.clear();
  });
  clearSyncCursor();
}
