"use client";

// WHAT: TanStack Query for one subject detail (+ optimistic grading patch helper).
// HOW: GET /api/subjects/:id; offline → Dexie cache + queue grading patches.
// SCREEN: Calculator, Grading System, Overview consumers.
// RISK: Medium — shared subject cache.

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  fetchSubjectDetail,
  patchSubject,
  type SubjectDetailDto,
} from "@/lib/api/subjects";
import { getOfflineCache, putOfflineCache } from "@/lib/offline/cache";
import {
  enqueueMutation,
  isBrowserOnline,
  newMutationId,
} from "@/lib/offline/queue";
import { notifyPendingChanged } from "@/lib/offline/sync-status";
import { queryKeys } from "@/lib/query/keys";

function detailCacheKey(subjectId: string) {
  return `gs:subject:${subjectId}`;
}

type AccountCache = { profile: { id: string } };

function localUserIdFromCache(
  queryClient: ReturnType<typeof useQueryClient>,
): string | null {
  return (
    queryClient.getQueryData<AccountCache>(queryKeys.account)?.profile.id ??
    null
  );
}

/** Subject detail query. */
export function useSubjectDetail(subjectId: string | null, enabled = true) {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: queryKeys.subjectDetail(subjectId ?? "none"),
    enabled: Boolean(enabled && subjectId?.trim()),
    queryFn: async () => {
      const id = subjectId!;
      const localUserId = localUserIdFromCache(queryClient);
      try {
        const detail = await fetchSubjectDetail(id);
        if (localUserId) {
          await putOfflineCache(localUserId, detailCacheKey(id), detail);
        }
        return detail;
      } catch (err) {
        if (localUserId) {
          const cached = await getOfflineCache<SubjectDetailDto>(
            localUserId,
            detailCacheKey(id),
          );
          if (cached) return cached;
        }
        throw err;
      }
    },
  });
}

/** Patch subject with optimistic grading (calculator scores / template). */
export function usePatchSubjectGrading(subjectId: string | null) {
  const queryClient = useQueryClient();
  const key = queryKeys.subjectDetail(subjectId ?? "none");

  return useMutation({
    mutationFn: async (grading: unknown) => {
      if (!subjectId) throw new Error("Missing subjectId");
      const localUserId = localUserIdFromCache(queryClient);
      if (!isBrowserOnline() && localUserId) {
        await enqueueMutation({
          id: newMutationId(),
          userId: localUserId,
          entity: "subject",
          operation: "patchGrading",
          payload: { subjectId, grading },
        });
        notifyPendingChanged();
        return null;
      }
      return patchSubject(subjectId, { grading });
    },
    onMutate: async (grading) => {
      if (!subjectId) return { previous: undefined };
      const localUserId = localUserIdFromCache(queryClient);
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<SubjectDetailDto>(key);
      if (previous) {
        const next = { ...previous, grading };
        queryClient.setQueryData<SubjectDetailDto>(key, next);
        if (localUserId) {
          void putOfflineCache(localUserId, detailCacheKey(subjectId), next);
        }
      }
      return { previous };
    },
    onError: (_err, _grading, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(key, ctx.previous);
    },
    onSettled: (_data, _err, _vars, ctx) => {
      if (!subjectId) return;
      // Offline queue: keep optimistic data; skip refetch that would fail.
      if (!isBrowserOnline()) return;
      if (_data === null && ctx?.previous) return;
      void queryClient.invalidateQueries({ queryKey: key });
      void queryClient.invalidateQueries({ queryKey: ["gs", "subjects"] });
      // Streak advances on calculator score writes — refresh /api/me.
      void queryClient.invalidateQueries({ queryKey: queryKeys.account });
    },
  });
}
