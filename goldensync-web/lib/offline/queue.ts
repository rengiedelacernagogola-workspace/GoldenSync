// WHAT: Pending mutation queue — enqueue offline writes, list/count, mark errors, drop.
// HOW: FIFO by createdAt; id is client UUID (also Idempotency-Key for creates).
// KEEP: Replay lives in replay.ts. RISK: Medium — wrong userId leaks nothing (scoped).

import {
  getOfflineDb,
  type PendingMutation,
} from "@/lib/offline/db";

export type EnqueueInput = Omit<PendingMutation, "createdAt" | "lastError">;

/** Add one offline mutation (idempotent id = no duplicate rows). */
export async function enqueueMutation(input: EnqueueInput): Promise<void> {
  const db = getOfflineDb();
  if (!db) return;
  await db.pending.put({
    ...input,
    createdAt: Date.now(),
  });
}

/** Oldest-first pending rows for a user. */
export async function listPendingMutations(
  userId: string,
): Promise<PendingMutation[]> {
  const db = getOfflineDb();
  if (!db || !userId) return [];
  return db.pending.where("userId").equals(userId).sortBy("createdAt");
}

/** How many writes are waiting. */
export async function countPendingMutations(userId: string): Promise<number> {
  const db = getOfflineDb();
  if (!db || !userId) return 0;
  return db.pending.where("userId").equals(userId).count();
}

/** Remove after successful replay. */
export async function removePendingMutation(id: string): Promise<void> {
  const db = getOfflineDb();
  if (!db) return;
  await db.pending.delete(id);
}

/** Store last replay error on the row (Sync failed UI). */
export async function markPendingMutationError(
  id: string,
  message: string,
): Promise<void> {
  const db = getOfflineDb();
  if (!db) return;
  await db.pending.update(id, { lastError: message });
}

/** New client UUID for queue + Idempotency-Key. */
export function newMutationId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `mut-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/** Browser online check (SSR → true so server paths never queue). */
export function isBrowserOnline(): boolean {
  if (typeof navigator === "undefined") return true;
  return navigator.onLine;
}
