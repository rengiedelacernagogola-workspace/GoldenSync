"use client";

// WHAT: Sync status context — Synced / Syncing / Offline / Sync failed + retry.
// HOW: online/offline listeners + pending count; replay on reconnect / Retry click.
// SCREEN: Small TopBar chip. KEEP: Cache-only; DB is SSOT. RISK: Medium.

import { useAuth } from "@clerk/nextjs";
import * as React from "react";

import { useLiveData } from "@/hooks/use-live-data";
import { clearOfflineOnSignOut } from "@/lib/offline/cache";
import {
  countPendingMutations,
  isBrowserOnline,
} from "@/lib/offline/queue";
import { replayPendingMutations } from "@/lib/offline/replay";
import {
  type SyncStatusKind,
  syncStatusLabel,
} from "@/lib/offline/sync-status-label";

export type { SyncStatusKind };
export { syncStatusLabel };

type SyncStatusState = {
  kind: SyncStatusKind;
  pending: number;
  lastError: string | null;
  retry: () => void;
  /** Call after enqueue so the chip updates without waiting for online. */
  refreshPending: () => void;
};

const SyncStatusContext = React.createContext<SyncStatusState | null>(null);

const PENDING_EVENT = "gs-offline-pending";

/** Notify listeners that the pending queue changed (same tab). */
export function notifyPendingChanged(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(PENDING_EVENT));
}

function deriveKind(
  online: boolean,
  syncing: boolean,
  pending: number,
  failed: boolean,
): SyncStatusKind {
  if (!online) return "offline";
  if (syncing) return "syncing";
  if (failed && pending > 0) return "failed";
  return "synced";
}

/** Provider — mount under LiveDataProvider (needs Postgres user id, not Clerk id). */
export function SyncStatusProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isSignedIn, isLoaded } = useAuth();
  const live = useLiveData();
  const localUserId = live.me?.id ?? null;
  const lastUserIdRef = React.useRef<string | null>(null);
  const [online, setOnline] = React.useState(true);
  const [syncing, setSyncing] = React.useState(false);
  const [pending, setPending] = React.useState(0);
  const [failed, setFailed] = React.useState(false);
  const [lastError, setLastError] = React.useState<string | null>(null);
  const replayingRef = React.useRef(false);

  React.useEffect(() => {
    if (localUserId) lastUserIdRef.current = localUserId;
  }, [localUserId]);

  const refreshPending = React.useCallback(() => {
    const uid = localUserId;
    if (!uid) {
      setPending(0);
      return;
    }
    void countPendingMutations(uid).then(setPending).catch(() => setPending(0));
  }, [localUserId]);

  const runReplay = React.useCallback(async () => {
    if (!localUserId || !isBrowserOnline() || replayingRef.current) return;
    replayingRef.current = true;
    setSyncing(true);
    setFailed(false);
    try {
      const result = await replayPendingMutations(localUserId);
      setLastError(result.lastError);
      if (result.failed > 0) setFailed(true);
      refreshPending();
    } catch (err) {
      setFailed(true);
      setLastError(
        err instanceof Error ? err.message : "Could not sync offline changes.",
      );
    } finally {
      setSyncing(false);
      replayingRef.current = false;
    }
  }, [localUserId, refreshPending]);

  React.useEffect(() => {
    setOnline(isBrowserOnline());
    function onOnline() {
      setOnline(true);
      void runReplay();
    }
    function onOffline() {
      setOnline(false);
    }
    function onPending() {
      refreshPending();
    }
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener(PENDING_EVENT, onPending);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener(PENDING_EVENT, onPending);
    };
  }, [runReplay, refreshPending]);

  React.useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      // Keep pending for last user; wipe read cache so the next person sees nothing.
      void clearOfflineOnSignOut(lastUserIdRef.current);
      setPending(0);
      setFailed(false);
      setLastError(null);
      return;
    }
    if (!localUserId) return;
    refreshPending();
    // Replay only — SyncFreshness owns online+delta ordering after flush.
    void runReplay();
  }, [isLoaded, isSignedIn, localUserId, refreshPending, runReplay]);

  const value = React.useMemo<SyncStatusState>(
    () => ({
      kind: deriveKind(online, syncing, pending, failed),
      pending,
      lastError,
      retry: () => {
        void runReplay();
      },
      refreshPending,
    }),
    [online, syncing, pending, failed, lastError, runReplay, refreshPending],
  );

  return (
    <SyncStatusContext.Provider value={value}>
      {children}
    </SyncStatusContext.Provider>
  );
}

/** Read sync status (TopBar chip / hooks after enqueue). */
export function useSyncStatus(): SyncStatusState {
  const ctx = React.useContext(SyncStatusContext);
  if (!ctx) {
    return {
      kind: "synced",
      pending: 0,
      lastError: null,
      retry: () => {},
      refreshPending: () => {},
    };
  }
  return ctx;
}
