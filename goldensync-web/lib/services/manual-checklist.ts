import "server-only";

// WHAT: User-defined checklist items separate from learning-plan weeks.
// HOW: requireOwnedSubject; blocks writes when semester is past.
// SCREEN: Manual checklist panel on subject.
// EDIT: DTO shape and ordering (position field).
// KEEP: Invariant I14 — must not affect grade engine inputs.
// RISK: High — database + ownership guards.

/**
 * Manual checklist — freeform items; never feeds Calculator (I14).
 */

import { dueDateISOToUtcNoon, toDueDateISO } from "@/lib/domain/due-dates";
import { isSemesterPast } from "@/lib/domain/semester-year";
import { db } from "@/lib/db";
import { requireOwnedSubject } from "@/lib/db/ownership-guards";
import { AppError, notFound } from "@/lib/http/errors";
import {
  normalizeDueDateInput,
  type CreateManualChecklistInput,
  type UpdateManualChecklistInput,
} from "@/lib/validation/manual-checklist";

async function requireEditableSubject(userId: string, subjectId: string) {
  const subject = await requireOwnedSubject(userId, subjectId);
  const semester = await db.orm.public.Semester.where({
    id: subject.semesterId,
    userId,
  }).first();
  if (!semester) throw notFound();
  if (isSemesterPast(semester.endDate)) {
    throw new AppError(
      "VALIDATION_FAILED",
      "Past semesters are view-only.",
    );
  }
  return subject;
}

export type ManualChecklistItemDto = {
  id: string;
  subjectId: string;
  title: string;
  detail: string;
  done: boolean;
  position: number;
  /** Asia/Manila calendar date YYYY-MM-DD, or null. */
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
};

function toIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") return value;
  return String(value);
}

function mapItem(row: {
  id: string;
  subjectId: string;
  title: string;
  detail: string;
  done: boolean;
  position: number;
  dueAt?: unknown;
  createdAt: unknown;
  updatedAt: unknown;
}): ManualChecklistItemDto {
  return {
    id: row.id,
    subjectId: row.subjectId,
    title: row.title,
    detail: row.detail,
    done: row.done,
    position: row.position,
    dueDate: toDueDateISO(
      row.dueAt instanceof Date || typeof row.dueAt === "string"
        ? row.dueAt
        : null,
    ),
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
  };
}

/** List manual checklist items ordered by position then createdAt. */
export async function listManualChecklist(
  userId: string,
  subjectId: string,
): Promise<ManualChecklistItemDto[]> {
  await requireOwnedSubject(userId, subjectId);
  const rows = await db.orm.public.ManualChecklistItem.where({
    subjectId,
  }).all();
  return rows
    .filter((row) => row.deletedAt == null)
    .map(mapItem)
    .sort((a, b) =>
      a.position !== b.position
        ? a.position - b.position
        : a.createdAt.localeCompare(b.createdAt),
    );
}

/** Add a manual checklist item (optional client id for offline/idempotent replay). */
export async function createManualChecklistItem(
  userId: string,
  subjectId: string,
  input: CreateManualChecklistInput,
): Promise<ManualChecklistItemDto> {
  await requireEditableSubject(userId, subjectId);

  // Revive or return existing row when client id was queued offline.
  if (input.id) {
    const byId = await db.orm.public.ManualChecklistItem.where({
      id: input.id,
    }).first();
    if (byId) {
      if (byId.subjectId !== subjectId) throw notFound();
      if (byId.deletedAt == null) return mapItem(byId);
      const dueDate = normalizeDueDateInput(input.dueDate);
      const dueAt =
        dueDate != null ? dueDateISOToUtcNoon(dueDate) : null;
      await db.orm.public.ManualChecklistItem.where({ id: input.id }).update({
        title: input.title,
        detail: input.detail ?? "",
        done: false,
        deletedAt: null,
        ...(dueAt !== undefined ? { dueAt } : {}),
      });
      const revived = await db.orm.public.ManualChecklistItem.where({
        id: input.id,
      }).first();
      if (!revived || revived.deletedAt != null) throw notFound();
      return mapItem(revived);
    }
  }

  const existing = (
    await db.orm.public.ManualChecklistItem.where({
      subjectId,
    }).all()
  ).filter((row) => row.deletedAt == null);
  const position =
    existing.length === 0
      ? 0
      : Math.max(...existing.map((r) => r.position)) + 1;

  const dueDate = normalizeDueDateInput(input.dueDate);
  const dueAt =
    dueDate != null ? dueDateISOToUtcNoon(dueDate) : null;
  const created = await db.orm.public.ManualChecklistItem.create({
    ...(input.id ? { id: input.id } : {}),
    subjectId,
    title: input.title,
    detail: input.detail ?? "",
    done: false,
    position,
    ...(dueAt ? { dueAt } : {}),
  });
  return mapItem(created);
}

/** Update a manual checklist item. */
export async function updateManualChecklistItem(
  userId: string,
  subjectId: string,
  itemId: string,
  input: UpdateManualChecklistInput,
): Promise<ManualChecklistItemDto> {
  await requireEditableSubject(userId, subjectId);
  const existing = await db.orm.public.ManualChecklistItem.where({
    id: itemId,
    subjectId,
  }).first();
  if (!existing || existing.deletedAt != null) throw notFound();

  const patch: Record<string, unknown> = {};
  if (input.title !== undefined) patch.title = input.title;
  if (input.detail !== undefined) patch.detail = input.detail;
  if (input.done !== undefined) patch.done = input.done;
  if (input.position !== undefined) patch.position = input.position;
  if (input.dueDate !== undefined) {
    const dueDate = normalizeDueDateInput(input.dueDate);
    patch.dueAt =
      dueDate == null ? null : dueDateISOToUtcNoon(dueDate);
  }

  await db.orm.public.ManualChecklistItem.where({ id: itemId }).update(patch);
  const updated = await db.orm.public.ManualChecklistItem.where({
    id: itemId,
  }).first();
  if (!updated || updated.deletedAt != null) throw notFound();
  return mapItem(updated);
}

/** Soft-delete a manual checklist item (idempotent if already deleted — offline replay safe). */
export async function deleteManualChecklistItem(
  userId: string,
  subjectId: string,
  itemId: string,
): Promise<void> {
  await requireEditableSubject(userId, subjectId);
  const existing = await db.orm.public.ManualChecklistItem.where({
    id: itemId,
    subjectId,
  }).first();
  if (!existing) throw notFound();
  if (existing.deletedAt != null) return;
  await db.orm.public.ManualChecklistItem.where({ id: itemId }).update({
    deletedAt: new Date(),
  });
}
