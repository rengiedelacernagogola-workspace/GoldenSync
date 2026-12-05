"use client";

// WHAT: On focus / reconnect, replay offline queue then pull /api/sync?since=.
// HOW: Replay first (avoid overwriting queued edits); await invalidate before advancing cursor.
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
import { replayPendingMutations } from "@/lib/offline/replay";
import { notifyPendingChanged } from "@/lib/offline/sync-status";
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
      // Replay queued offline writes before delta invalidate can clobber optimistic UI.
      const replay = await replayPendingMutations(userId);
      notifyPendingChanged();
      if (replay.ok > 0) {
        await queryClient.invalidateQueries({ queryKey: queryKeys.root });
      }

      const since = readSyncCursor(userId);
      const delta = await fetchSyncDelta(since);
      if (syncDeltaHasChanges(delta)) {
        await queryClient.invalidateQueries({ queryKey: queryKeys.root });
      } else if (delta.streak) {
        // Streak-only refresh — patch /api/me cache without full tree invalidate.
        queryClient.setQueryData(
          queryKeys.account,
          (old: { profile: Record<string, unknown>; list: unknown } | undefined) => {
            if (!old?.profile) return old;
            return {
              ...old,
              profile: {
                ...old.profile,
                timezone: delta.streak.timezone,
                currentStreak: delta.streak.currentStreak,
                longestStreak: delta.streak.longestStreak,
                lastActiveDate: delta.streak.lastActiveDate,
              },
            };
          },
        );
      }
      // Only advance cursor after invalidate settles so a failed pull can retry the same since.
      writeSyncCursor(userId, delta.serverTime);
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
      if (document.visibilityState === "hidden") return;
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
