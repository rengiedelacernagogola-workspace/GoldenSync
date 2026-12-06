// WHAT: Dexie IndexedDB — query cache + pending mutation queue (browser only).
// HOW: One DB `goldensync-offline`; cache overwritten on fetch; queue replayed online.
// KEEP: Never the SSOT — Postgres remains source of truth. RISK: Medium — device-local only.

import Dexie, { type EntityTable } from "dexie";

/** Cached API payload keyed by TanStack-style cache key string. */
export type OfflineCacheRow = {
  key: string;
  userId: string;
  data: unknown;
  updatedAt: number;
};

/** One offline write waiting to hit the API (FIFO by createdAt). */
export type PendingMutation = {
  id: string;
  userId: string;
  entity: "subject" | "manualChecklist";
  operation: "patchGrading" | "create" | "update" | "delete";
  payload: Record<string, unknown>;
  createdAt: number;
  lastError?: string;
};

class GoldenSyncOfflineDb extends Dexie {
  cache!: EntityTable<OfflineCacheRow, "key">;
  pending!: EntityTable<PendingMutation, "id">;

  constructor() {
    super("goldensync-offline");
    this.version(1).stores({
      cache: "key, userId, updatedAt",
      pending: "id, userId, createdAt",
    });
  }
}

let db: GoldenSyncOfflineDb | null = null;

/** Lazy Dexie instance (undefined during SSR). */
export function getOfflineDb(): GoldenSyncOfflineDb | null {
  if (typeof window === "undefined") return null;
  if (!db) db = new GoldenSyncOfflineDb();
  return db;
}
