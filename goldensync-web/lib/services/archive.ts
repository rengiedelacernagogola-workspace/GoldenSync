import "server-only";

// WHAT: Restore soft-deleted subjects within ARCHIVE_RESTORE_DAYS.
// HOW: Clear archivedAt after ownership, window, uniqueness, and semester cap checks.
// SCREEN: Account → Recently deleted; dashboard Undo toast after delete.
// KEEP: Partial unique index on (semesterId, courseCodeNorm) WHERE archivedAt IS NULL.
// RISK: High — restore can conflict with a new active subject of the same code.

/**
 * Subject restore within ARCHIVE_RESTORE_DAYS (architecture §7.7 / Appendix B).
 */

import { limits } from "@/lib/config/limits";
import { db } from "@/lib/db";
import { requireOwnedSubject } from "@/lib/db/ownership-guards";
import { AppError } from "@/lib/http/errors";
import { getSubjectForUser } from "@/lib/queries/subjects";
import type { SubjectDto } from "@/lib/services/mappers";

const RESTORE_MS = limits.ARCHIVE_RESTORE_DAYS * 24 * 60 * 60 * 1000;

/**
 * Restore an owned archived subject if still inside the restore window
 * and no active sibling shares the same course code.
 */
export async function restoreSubject(
  userId: string,
  subjectId: string,
): Promise<SubjectDto> {
  const current = await requireOwnedSubject(userId, subjectId);

  if (!current.archivedAt) {
    throw new AppError("VALIDATION_FAILED", "Subject is not deleted.");
  }

  const archivedAt =
    current.archivedAt instanceof Date
      ? current.archivedAt
      : new Date(String(current.archivedAt));

  if (Date.now() - archivedAt.getTime() > RESTORE_MS) {
    throw new AppError(
      "VALIDATION_FAILED",
      `Restore window of ${limits.ARCHIVE_RESTORE_DAYS} days has expired.`,
    );
  }

  const active = await db.orm.public.Subject.where({
    semesterId: current.semesterId,
    archivedAt: null,
  }).all();

  if (active.length >= limits.MAX_ACTIVE_SUBJECTS_PER_SEMESTER) {
    throw new AppError(
      "LIMIT_REACHED",
      `At most ${limits.MAX_ACTIVE_SUBJECTS_PER_SEMESTER} active subjects per semester.`,
    );
  }

  if (active.some((s) => s.courseCodeNorm === current.courseCodeNorm)) {
    throw new AppError(
      "DUPLICATE_COURSE_CODE",
      "An active subject with this course code already exists in the semester.",
      { courseCodeNorm: current.courseCodeNorm },
    );
  }

  await db.orm.public.Subject.where({ id: subjectId }).update({
    archivedAt: null,
  });

  return getSubjectForUser(userId, subjectId);
}
