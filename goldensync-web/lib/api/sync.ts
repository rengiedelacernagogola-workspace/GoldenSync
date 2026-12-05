// WHAT: Browser client for GET /api/sync?since= cross-device delta.
// HOW: apiFetch envelope; since is last serverTime (or omitted for full).
// RISK: Medium — drives cache invalidation.

import { apiFetch } from "@/lib/api/client";

export type SyncStreakDto = {
  timezone: string;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
};

/** Mirror of server SyncDeltaDto — keep loose so client never imports server-only. */
export type SyncDeltaResponse = {
  serverTime: string;
  since: string;
  streak: SyncStreakDto;
  changed: Record<string, unknown[]>;
  deleted: Record<string, string[]>;
};

/** GET /api/sync?since= — omit since for epoch (full active + deletes). */
export function fetchSyncDelta(since?: string | null) {
  const q =
    since && since.trim()
      ? `?since=${encodeURIComponent(since.trim())}`
      : "";
  return apiFetch<SyncDeltaResponse>(`/api/sync${q}`);
}
