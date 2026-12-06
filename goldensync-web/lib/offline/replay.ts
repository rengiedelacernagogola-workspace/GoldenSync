// WHAT: Replay pending IndexedDB mutations to the API in FIFO order.
// HOW: subject.patchGrading → PATCH subject; checklist create/update/delete → checklist APIs.
// KEEP: Creates send stable Idempotency-Key (= mutation id). RISK: High — double-writes if keys break.

import {
  createManualChecklistItem,
  deleteManualChecklistItem,
  patchManualChecklistItem,
} from "@/lib/api/manual-checklist";
import { patchSubject } from "@/lib/api/subjects";
import {
  listPendingMutations,
  markPendingMutationError,
  removePendingMutation,
} from "@/lib/offline/queue";
import type { PendingMutation } from "@/lib/offline/db";

async function replayOne(row: PendingMutation): Promise<void> {
  const p = row.payload;
  if (row.entity === "subject" && row.operation === "patchGrading") {
    const subjectId = String(p.subjectId ?? "");
    await patchSubject(subjectId, {
      grading: p.grading,
      clientActivityAt: new Date(row.createdAt).toISOString(),
    });
    return;
  }
  if (row.entity === "manualChecklist") {
    const subjectId = String(p.subjectId ?? "");
    if (row.operation === "create") {
      await createManualChecklistItem(
        subjectId,
        {
          id: typeof p.id === "string" ? p.id : row.id,
          title: String(p.title ?? ""),
          detail: typeof p.detail === "string" ? p.detail : "",
          dueDate:
            p.dueDate === null || typeof p.dueDate === "string"
              ? (p.dueDate as string | null)
              : null,
        },
        { idempotencyKey: row.id },
      );
      return;
    }
    const itemId = String(p.itemId ?? "");
    if (row.operation === "update") {
      await patchManualChecklistItem(subjectId, itemId, {
        title: typeof p.title === "string" ? p.title : undefined,
        detail: typeof p.detail === "string" ? p.detail : undefined,
        done: typeof p.done === "boolean" ? p.done : undefined,
        dueDate:
          p.dueDate === null || typeof p.dueDate === "string"
            ? (p.dueDate as string | null)
            : undefined,
      });
      return;
    }
    if (row.operation === "delete") {
      await deleteManualChecklistItem(subjectId, itemId);
      return;
    }
  }
  throw new Error(`Unknown pending mutation: ${row.entity}.${row.operation}`);
}

export type ReplayResult = {
  ok: number;
  failed: number;
  lastError: string | null;
};

const replayLocks = new Map<string, Promise<ReplayResult>>();

/** Replay all pending rows for a user; stop on first hard failure so order stays safe. */
export async function replayPendingMutations(
  userId: string,
): Promise<ReplayResult> {
  const existing = replayLocks.get(userId);
  if (existing) return existing;

  const run = (async (): Promise<ReplayResult> => {
    const rows = await listPendingMutations(userId);
    let ok = 0;
    let failed = 0;
    let lastError: string | null = null;

    for (const row of rows) {
      try {
        await replayOne(row);
        await removePendingMutation(row.id);
        ok += 1;
      } catch (err) {
        failed += 1;
        lastError =
          err instanceof Error
            ? err.message
            : "Sync failed for a queued change.";
        await markPendingMutationError(row.id, lastError);
        break;
      }
    }

    return { ok, failed, lastError };
  })();

  replayLocks.set(userId, run);
  try {
    return await run;
  } finally {
    replayLocks.delete(userId);
  }
}
