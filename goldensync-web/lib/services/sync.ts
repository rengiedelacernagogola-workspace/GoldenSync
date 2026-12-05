import "server-only";

// WHAT: Delta sync for cross-device freshness — changed + soft-deleted since `since`.
// HOW: Load owned graph, filter in memory by timestamps (Composer where = equality).
// SCREEN: Invisible; client calls on focus/reconnect. RISK: High — ownership scoped.
// shortcut: in-memory filter OK for student-scale data; add SQL range filters if lists grow large.

import { db } from "@/lib/db";
import { toDueDateISO } from "@/lib/domain/due-dates";
import { touchedAfter, toEpochMs } from "@/lib/domain/sync-delta";
import {
  mapAssessment,
  mapSemester,
  mapSubject,
  type AssessmentDto,
  type SemesterDto,
  type SubjectDto,
} from "@/lib/services/mappers";
import type { ManualChecklistItemDto } from "@/lib/services/manual-checklist";
import { getStreakForUser, type StreakDto } from "@/lib/services/streak";

function toIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") return value;
  return String(value);
}

export type SyncScoreDto = {
  id: string;
  assessmentId: string;
  subjectId: string;
  score: string | null;
  max: string;
  version: number;
  updatedAt: string;
};

export type SyncDeltaDto = {
  serverTime: string;
  since: string;
  /** Always current — every device shows the same streak. */
  streak: StreakDto;
  changed: {
    semesters: Array<SemesterDto & { updatedAt: string }>;
    subjects: Array<SubjectDto & { updatedAt: string }>;
    assessments: Array<AssessmentDto & { updatedAt: string }>;
    scores: SyncScoreDto[];
    manualChecklist: ManualChecklistItemDto[];
  };
  deleted: {
    semesters: string[];
    subjects: string[];
    assessments: string[];
    scores: string[];
    manualChecklist: string[];
  };
};

/** Build owned delta since ISO/epoch timestamp (empty since = from epoch). */
export async function getSyncDeltaForUser(
  userId: string,
  sinceRaw: string | null,
): Promise<SyncDeltaDto> {
  const sinceMs = toEpochMs(sinceRaw) ?? 0;
  const since =
    sinceMs > 0 ? new Date(sinceMs).toISOString() : new Date(0).toISOString();

  const semesters = await db.orm.public.Semester.where({ userId }).all();
  const semesterIds = new Set(semesters.map((s) => s.id));

  const subjectRows = [];
  for (const sem of semesters) {
    const rows = await db.orm.public.Subject.where({
      semesterId: sem.id,
    }).all();
    subjectRows.push(...rows);
  }

  const subjectIdSet = new Set(subjectRows.map((s) => s.id));

  const changedSemesters: SyncDeltaDto["changed"]["semesters"] = [];
  const deletedSemesters: string[] = [];
  for (const row of semesters) {
    if (!touchedAfter(row, sinceMs)) continue;
    if (row.archivedAt != null) deletedSemesters.push(row.id);
    else {
      changedSemesters.push({
        ...mapSemester(row),
        updatedAt: toIso(row.updatedAt),
      });
    }
  }

  const changedSubjects: SyncDeltaDto["changed"]["subjects"] = [];
  const deletedSubjects: string[] = [];
  for (const row of subjectRows) {
    if (!semesterIds.has(row.semesterId)) continue;
    if (!touchedAfter(row, sinceMs)) continue;
    if (row.archivedAt != null) deletedSubjects.push(row.id);
    else {
      changedSubjects.push({
        ...mapSubject(row),
        updatedAt: toIso(row.updatedAt),
      });
    }
  }

  const changedAssessments: SyncDeltaDto["changed"]["assessments"] = [];
  const deletedAssessments: string[] = [];
  const assessmentSubject = new Map<string, string>();

  for (const subjectId of subjectIdSet) {
    const rows = await db.orm.public.Assessment.where({ subjectId }).all();
    for (const row of rows) {
      assessmentSubject.set(row.id, subjectId);
      if (!touchedAfter(row, sinceMs)) continue;
      if (row.deletedAt != null) deletedAssessments.push(row.id);
      else {
        changedAssessments.push({
          ...mapAssessment(row),
          updatedAt: toIso(row.updatedAt),
        });
      }
    }
  }

  const changedScores: SyncScoreDto[] = [];
  const deletedScores: string[] = [];
  for (const [assessmentId, subjectId] of assessmentSubject) {
    const row = await db.orm.public.Score.where({ assessmentId }).first();
    if (!row || !touchedAfter(row, sinceMs)) continue;
    if (row.deletedAt != null) deletedScores.push(row.id);
    else {
      changedScores.push({
        id: row.id,
        assessmentId: row.assessmentId,
        subjectId,
        score: row.score == null ? null : String(row.score),
        max: String(row.max),
        version: row.version,
        updatedAt: toIso(row.updatedAt),
      });
    }
  }

  const changedChecklist: ManualChecklistItemDto[] = [];
  const deletedChecklist: string[] = [];
  for (const subjectId of subjectIdSet) {
    const rows = await db.orm.public.ManualChecklistItem.where({
      subjectId,
    }).all();
    for (const row of rows) {
      if (!touchedAfter(row, sinceMs)) continue;
      if (row.deletedAt != null) deletedChecklist.push(row.id);
      else {
        changedChecklist.push({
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
        });
      }
    }
  }

  const streak = await getStreakForUser(userId);

  // Stamp after reads so concurrent writes during the query are not clipped by an early cursor.
  const serverTime = new Date().toISOString();

  return {
    serverTime,
    since,
    streak,
    changed: {
      semesters: changedSemesters,
      subjects: changedSubjects,
      assessments: changedAssessments,
      scores: changedScores,
      manualChecklist: changedChecklist,
    },
    deleted: {
      semesters: deletedSemesters,
      subjects: deletedSubjects,
      assessments: deletedAssessments,
      scores: deletedScores,
      manualChecklist: deletedChecklist,
    },
  };
}
