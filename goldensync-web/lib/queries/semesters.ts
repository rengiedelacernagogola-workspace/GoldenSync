import "server-only";

// WHAT: List/load semesters for the current user (read path).
// HOW: db queries filtered by userId + mapSemester DTOs; active excludes archivedAt.
// SCREEN: Semester picker, layout bootstrap, Account → Recently deleted.
// EDIT: Sort order for list queries.
// KEEP: Never query semesters without userId filter.
// RISK: High — database + auth scoping.

/**
 * Semester reads for Server Components / services (architecture §4).
 */

import { db } from "@/lib/db";
import { yearLevelName } from "@/lib/domain/semester-year";
import { mapSemester, type SemesterDto } from "@/lib/services/mappers";
import { notFound } from "@/lib/http/errors";

/** List active (non-archived) semesters owned by userId (newest first). */
export async function listSemestersForUser(userId: string): Promise<SemesterDto[]> {
  const rows = await db.orm.public.Semester.where({ userId }).all();
  return rows
    .filter((row) => row.archivedAt == null)
    .map(mapSemester)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export type ArchivedSemesterDto = {
  id: string;
  label: string;
  yearLevel: number;
  yearLevelName: string;
  archivedAt: string;
};

/** Soft-archived semesters for Account → Recently deleted (newest archive first). */
export async function listArchivedSemestersForUser(
  userId: string,
): Promise<ArchivedSemesterDto[]> {
  const rows = await db.orm.public.Semester.where({ userId }).all();
  const archived = rows
    .filter((row) => row.archivedAt != null)
    .map((row) => {
      const dto = mapSemester(row);
      return {
        id: dto.id,
        label: dto.label,
        yearLevel: dto.yearLevel,
        yearLevelName: yearLevelName(dto.yearLevel),
        archivedAt: dto.archivedAt as string,
      };
    })
    .sort((a, b) => b.archivedAt.localeCompare(a.archivedAt));
  return archived;
}

/** Get one owned active semester or 404. */
export async function getSemesterForUser(
  userId: string,
  semesterId: string,
): Promise<SemesterDto> {
  const row = await db.orm.public.Semester.where({
    id: semesterId,
    userId,
  }).first();
  if (!row || row.archivedAt != null) throw notFound();
  return mapSemester(row);
}
