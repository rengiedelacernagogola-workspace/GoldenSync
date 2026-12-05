import "server-only";

// WHAT: Create/update/delete semesters for the signed-in user.
// HOW: Overlap checks via domain semester-dates; userId on every row.
// SCREEN: Semester manager UI and onboarding.
// EDIT: Validation imports from lib/validation/semester.ts.
// KEEP: ownedSemesterWhere for reads after write.
// RISK: High — database + auth (userId must match session).

/**
 * Semester write use-cases (architecture Phase 1).
 */

import { limits } from "@/lib/config/limits";
import { db } from "@/lib/db";
import {
  findConflictingSemester,
  isValidSemesterRange,
  parseSemesterDate,
} from "@/lib/domain/semester-dates";
import { AppError, notFound } from "@/lib/http/errors";
import {
  listSemestersForUser,
  getSemesterForUser,
} from "@/lib/queries/semesters";
import { mapSemester, type SemesterDto } from "@/lib/services/mappers";
import type {
  CreateSemesterInput,
  PatchSemesterInput,
} from "@/lib/validation/semester";

export { listSemestersForUser, getSemesterForUser };

/** Active (non-archived) semesters for limits + overlap checks. */
async function listActiveSemesterRows(userId: string) {
  const existing = await db.orm.public.Semester.where({ userId }).all();
  return existing.filter((row) => row.archivedAt == null);
}

/** Create a semester for the signed-in user (max 30 active). */
export async function createSemester(
  userId: string,
  input: CreateSemesterInput,
): Promise<SemesterDto> {
  const active = await listActiveSemesterRows(userId);
  if (active.length >= limits.MAX_SEMESTERS_PER_USER) {
    throw new AppError(
      "LIMIT_REACHED",
      `You can have at most ${limits.MAX_SEMESTERS_PER_USER} semesters.`,
    );
  }

  const forYearLevel = active.filter(
    (row) =>
      (typeof row.yearLevel === "number" ? row.yearLevel : 1) ===
      input.yearLevel,
  );
  if (forYearLevel.length >= limits.MAX_SEMESTERS_PER_YEAR_LEVEL) {
    throw new AppError(
      "LIMIT_REACHED",
      `You can have at most ${limits.MAX_SEMESTERS_PER_YEAR_LEVEL} semesters for this year level.`,
    );
  }

  const start = parseSemesterDate(input.startDate);
  const end = parseSemesterDate(input.endDate);
  if (!start || !end) {
    throw new AppError(
      "VALIDATION_FAILED",
      "Start date and end date must be valid calendar dates.",
    );
  }
  if (!isValidSemesterRange(start, end)) {
    throw new AppError(
      "VALIDATION_FAILED",
      "End date must be after start date.",
    );
  }

  const conflict = findConflictingSemester(start, end, active);
  if (conflict) {
    throw new AppError(
      "VALIDATION_FAILED",
      `Date range overlaps existing semester “${conflict.label}” (${conflict.startDate} → ${conflict.endDate}).`,
      { conflict },
    );
  }

  const row = await db.orm.public.Semester.create({
    userId,
    label: input.label,
    yearLevel: input.yearLevel,
    startDate: start,
    endDate: end,
    skippedWeeks: input.skippedWeeks,
  });

  return mapSemester(row);
}

/** Patch owned semester fields. */
export async function updateSemester(
  userId: string,
  semesterId: string,
  input: PatchSemesterInput,
): Promise<SemesterDto> {
  const current = await db.orm.public.Semester.where({
    id: semesterId,
    userId,
  }).first();
  if (!current) throw notFound();
  if (current.archivedAt != null) {
    throw new AppError("VALIDATION_FAILED", "Archived semesters cannot be edited.");
  }

  const start = input.startDate
    ? parseSemesterDate(input.startDate)
    : parseSemesterDate(String(current.startDate));
  const end = input.endDate
    ? parseSemesterDate(input.endDate)
    : parseSemesterDate(String(current.endDate));
  if (!start || !end) {
    throw new AppError(
      "VALIDATION_FAILED",
      "Start date and end date must be valid calendar dates.",
    );
  }
  if (!isValidSemesterRange(start, end)) {
    throw new AppError(
      "VALIDATION_FAILED",
      "End date must be after start date.",
    );
  }

  const siblings = await listActiveSemesterRows(userId);
  const conflict = findConflictingSemester(start, end, siblings, semesterId);
  if (conflict) {
    throw new AppError(
      "VALIDATION_FAILED",
      `Date range overlaps existing semester “${conflict.label}” (${conflict.startDate} → ${conflict.endDate}).`,
      { conflict },
    );
  }

  if (input.yearLevel !== undefined && input.yearLevel !== current.yearLevel) {
    const forYear = siblings.filter(
      (row) =>
        row.id !== semesterId &&
        (typeof row.yearLevel === "number" ? row.yearLevel : 1) ===
          input.yearLevel,
    );
    if (forYear.length >= limits.MAX_SEMESTERS_PER_YEAR_LEVEL) {
      throw new AppError(
        "LIMIT_REACHED",
        `You can have at most ${limits.MAX_SEMESTERS_PER_YEAR_LEVEL} semesters for this year level.`,
      );
    }
  }

  await db.orm.public.Semester.where({ id: semesterId, userId }).update({
    ...(input.label !== undefined ? { label: input.label } : {}),
    ...(input.yearLevel !== undefined ? { yearLevel: input.yearLevel } : {}),
    ...(input.startDate !== undefined ? { startDate: start } : {}),
    ...(input.endDate !== undefined ? { endDate: end } : {}),
    ...(input.skippedWeeks !== undefined
      ? { skippedWeeks: input.skippedWeeks }
      : {}),
  });

  return getSemesterForUser(userId, semesterId);
}

/**
 * WHAT: Soft-archive one owned semester into Account → Recently deleted (view-only).
 * HOW: Set Semester.archivedAt and archive all of its subjects with the same timestamp.
 * KEEP: Row stays in DB; active picker / create overlap ignore archivedAt IS NOT NULL.
 * RISK: Medium — active semester id may still point here; caller must refresh/clear.
 */
export async function deleteSemester(
  userId: string,
  semesterId: string,
): Promise<void> {
  const current = await db.orm.public.Semester.where({
    id: semesterId,
    userId,
  }).first();
  if (!current) throw notFound();
  if (current.archivedAt != null) {
    throw new AppError("VALIDATION_FAILED", "Semester is already archived.");
  }

  const now = new Date();
  await db.orm.public.Semester.where({ id: semesterId, userId }).update({
    archivedAt: now,
  });

  const subjects = await db.orm.public.Subject.where({
    semesterId,
  }).all();
  for (const subject of subjects) {
    if (subject.archivedAt != null) continue;
    await db.orm.public.Subject.where({ id: subject.id }).update({
      archivedAt: now,
    });
  }
}

/** Alias — soft-archive (same as deleteSemester after soft-archive migration). */
export const archiveSemester = deleteSemester;
