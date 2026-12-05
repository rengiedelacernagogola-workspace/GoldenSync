"use client";

// WHAT: On focus / reconnect, pull /api/sync?since= and invalidate stale queries.
// HOW: Cursor in sessionStorage; TanStack already refetchOnFocus — delta gates extra work.
// SCREEN: Invisible under (app) layout. RISK: Medium — cross-device freshness.

import { useQueryClient } from "@tanstack/react-query";
import * as React from "react";

import { useLiveData } from "@/hooks/use-live-data";
import { fetchSyncDelta } from "@/lib/api/sync";
import { syncDeltaHasChanges } from "@/lib/domain/sync-delta";
import {
  clearSyncCursor,
  readSyncCursor,
  writeSyncCursor,
} from "@/lib/offline/sync-cursor";
import { isBrowserOnline } from "@/lib/offline/queue";
import { queryKeys } from "@/lib/query/keys";

/** Pull delta and refresh React Query when another device changed data. */
export function SyncFreshness() {
  const live = useLiveData();
  const queryClient = useQueryClient();
  const userId = live.me?.id ?? null;
  const runningRef = React.useRef(false);

  const pull = React.useCallback(async () => {
    if (!userId || !isBrowserOnline() || runningRef.current) return;
    runningRef.current = true;
    try {
      const since = readSyncCursor(userId);
      const delta = await fetchSyncDelta(since);
      writeSyncCursor(userId, delta.serverTime);
      if (syncDeltaHasChanges(delta)) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.root });
      }
    } catch {
      /* offline / soft-lock — TanStack reconnect refetch still applies */
    } finally {
      runningRef.current = false;
    }
  }, [userId, queryClient]);

  React.useEffect(() => {
    if (!userId) {
      clearSyncCursor();
      return;
    }
    void pull();

    function onFocus() {
      void pull();
    }
    function onOnline() {
      void pull();
    }
    window.addEventListener("focus", onFocus);
    window.addEventListener("online", onOnline);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", onOnline);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [userId, pull]);

  return null;
}
