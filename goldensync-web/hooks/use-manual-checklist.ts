"use client";

// WHAT: TanStack Query for manual checklist with optimistic toggle/edit/delete.
// HOW: Cache keyed by subjectId; offline → Dexie queue; mutations roll back on error.
// SCREEN: ManualChecklistCard on Checklist page.
// KEEP: I14 — never feeds grade engine. RISK: Medium — optimistic UI.

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  addManualChecklistItem,
  deleteManualChecklistItem,
  loadManualChecklist,
  updateManualChecklistItem,
  type ManualChecklistItem,
} from "@/lib/checklist/manual-items";
import { getOfflineCache, putOfflineCache } from "@/lib/offline/cache";
import {
  enqueueMutation,
  isBrowserOnline,
  newMutationId,
} from "@/lib/offline/queue";
import { notifyPendingChanged } from "@/lib/offline/sync-status";
import { queryKeys } from "@/lib/query/keys";

function checklistCacheKey(subjectId: string) {
  return `gs:manual-checklist:${subjectId}`;
}

type AccountCache = { profile: { id: string } };

/** Live manual checklist query + optimistic mutations for one subject. */
export function useManualChecklist(subjectId: string) {
  const queryClient = useQueryClient();
  const localUserId =
    queryClient.getQueryData<AccountCache>(queryKeys.account)?.profile.id ??
    null;
  const key = queryKeys.manualChecklist(subjectId);

  const query = useQuery({
    queryKey: key,
    enabled: Boolean(subjectId.trim()),
    queryFn: async () => {
      try {
        const items = await loadManualChecklist(subjectId);
        if (localUserId) {
          await putOfflineCache(
            localUserId,
            checklistCacheKey(subjectId),
            items,
          );
        }
        return items;
      } catch (err) {
        if (localUserId) {
          const cached = await getOfflineCache<ManualChecklistItem[]>(
            localUserId,
            checklistCacheKey(subjectId),
          );
          if (cached) return cached;
        }
        throw err;
      }
    },
  });

  const persistList = (next: ManualChecklistItem[]) => {
    queryClient.setQueryData(key, next);
    if (localUserId) {
      void putOfflineCache(localUserId, checklistCacheKey(subjectId), next);
    }
  };

  const addMutation = useMutation({
    mutationFn: async (body: {
      title: string;
      detail?: string;
      dueDate?: string | null;
    }): Promise<ManualChecklistItem[]> => {
      if (!isBrowserOnline() && localUserId) {
        const id = newMutationId();
        const now = Date.now();
        const optimistic: ManualChecklistItem = {
          id,
          title: body.title.trim(),
          detail: (body.detail ?? "").trim(),
          done: false,
          dueDate: body.dueDate ?? null,
          createdAt: now,
          updatedAt: now,
        };
        await enqueueMutation({
          id,
          userId: localUserId,
          entity: "manualChecklist",
          operation: "create",
          payload: {
            id,
            subjectId,
            title: optimistic.title,
            detail: optimistic.detail,
            dueDate: optimistic.dueDate,
          },
        });
        notifyPendingChanged();
        const previous =
          queryClient.getQueryData<ManualChecklistItem[]>(key) ?? [];
        return [...previous, optimistic];
      }
      return addManualChecklistItem(subjectId, body);
    },
    onSuccess: (result) => {
      persistList(result);
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (args: {
      itemId: string;
      patch: {
        title?: string;
        detail?: string;
        done?: boolean;
        dueDate?: string | null;
      };
    }) => {
      if (!isBrowserOnline() && localUserId) {
        await enqueueMutation({
          id: newMutationId(),
          userId: localUserId,
          entity: "manualChecklist",
          operation: "update",
          payload: {
            subjectId,
            itemId: args.itemId,
            ...args.patch,
          },
        });
        notifyPendingChanged();
        return null;
      }
      return updateManualChecklistItem(subjectId, args.itemId, args.patch);
    },
    onMutate: async (args) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<ManualChecklistItem[]>(key);
      if (previous) {
        const next = previous.map((item) =>
          item.id === args.itemId ? { ...item, ...args.patch } : item,
        );
        persistList(next);
      }
      return { previous };
    },
    onError: (_err, _args, ctx) => {
      if (ctx?.previous) persistList(ctx.previous);
    },
    onSuccess: (next) => {
      if (next) persistList(next);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (itemId: string) => {
      if (!isBrowserOnline() && localUserId) {
        await enqueueMutation({
          id: newMutationId(),
          userId: localUserId,
          entity: "manualChecklist",
          operation: "delete",
          payload: { subjectId, itemId },
        });
        notifyPendingChanged();
        return null;
      }
      return deleteManualChecklistItem(subjectId, itemId);
    },
    onMutate: async (itemId) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<ManualChecklistItem[]>(key);
      if (previous) {
        persistList(previous.filter((item) => item.id !== itemId));
      }
      return { previous };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.previous) persistList(ctx.previous);
    },
    onSuccess: (next) => {
      if (next) persistList(next);
    },
  });

  return {
    items: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error,
    add: addMutation.mutateAsync,
    update: updateMutation.mutateAsync,
    remove: deleteMutation.mutateAsync,
    isMutating:
      addMutation.isPending ||
      updateMutation.isPending ||
      deleteMutation.isPending,
  };
}
