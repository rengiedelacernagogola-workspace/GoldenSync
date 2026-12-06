// WHAT: UI-friendly loaders for manual checklist items (maps DTOs ↔ local shape).
// HOW: Wraps lib/api/manual-checklist; swallows fetch errors to empty list where noted.
// SCREEN: Subject manual checklist. RISK: Low — not used for grades.

/**
 * Manual checklist items — API-backed per subject (never feeds Calculator).
 */

import {
  createManualChecklistItem as apiCreate,
  deleteManualChecklistItem as apiDelete,
  fetchManualChecklist,
  patchManualChecklistItem,
  type ManualChecklistItemDto,
} from "@/lib/api/manual-checklist";

export interface ManualChecklistItem {
  id: string;
  title: string;
  detail: string;
  done: boolean;
  /** YYYY-MM-DD or null. */
  dueDate: string | null;
  createdAt: number;
  updatedAt: number;
}

function fromDto(row: ManualChecklistItemDto): ManualChecklistItem {
  return {
    id: row.id,
    title: row.title,
    detail: row.detail,
    done: row.done,
    dueDate: row.dueDate ?? null,
    createdAt: Date.parse(row.createdAt) || Date.now(),
    updatedAt: Date.parse(row.updatedAt) || Date.now(),
  };
}

/** Load manual checklist items for a subject (throws so callers can fall back to Dexie). */
export async function loadManualChecklist(
  subjectId: string,
): Promise<ManualChecklistItem[]> {
  const rows = await fetchManualChecklist(subjectId);
  return rows.map(fromDto).sort((a, b) => a.createdAt - b.createdAt);
}

/** Add a manual item. */
export async function addManualChecklistItem(
  subjectId: string,
  input: {
    id?: string;
    title: string;
    detail?: string;
    dueDate?: string | null;
  },
): Promise<ManualChecklistItem[]> {
  const title = input.title.trim();
  if (!title) return loadManualChecklist(subjectId);
  await apiCreate(subjectId, {
    ...(input.id ? { id: input.id } : {}),
    title,
    detail: (input.detail ?? "").trim(),
    dueDate: input.dueDate ?? null,
  });
  return loadManualChecklist(subjectId);
}

/** Update fields on a manual item. */
export async function updateManualChecklistItem(
  subjectId: string,
  id: string,
  patch: Partial<
    Pick<ManualChecklistItem, "title" | "detail" | "done" | "dueDate">
  >,
): Promise<ManualChecklistItem[]> {
  await patchManualChecklistItem(subjectId, id, {
    title: patch.title?.trim(),
    detail: patch.detail?.trim(),
    done: patch.done,
    ...(patch.dueDate !== undefined ? { dueDate: patch.dueDate } : {}),
  });
  return loadManualChecklist(subjectId);
}

/** Delete a manual item. */
export async function deleteManualChecklistItem(
  subjectId: string,
  id: string,
): Promise<ManualChecklistItem[]> {
  await apiDelete(subjectId, id);
  return loadManualChecklist(subjectId);
}
