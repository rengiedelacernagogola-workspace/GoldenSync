// WHAT: Pure sync-status label helper (no React) for UI + unit tests.

export type SyncStatusKind = "synced" | "syncing" | "offline" | "failed";

/** Derive label text for tests / UI. */
export function syncStatusLabel(kind: SyncStatusKind, pending: number): string {
  switch (kind) {
    case "offline":
      return pending > 0 ? `Offline · ${pending}` : "Offline";
    case "syncing":
      return "Syncing";
    case "failed":
      return "Sync failed";
    default:
      return "Synced";
  }
}
