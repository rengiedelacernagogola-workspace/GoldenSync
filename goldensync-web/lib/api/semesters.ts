// WHAT: Semesters, subjects list, create subject, and /api/me profile — shared API wrappers.
// HOW: apiFetch adds JSON envelope + cookies; POST create* uses idempotent flag.
// KEEP: SubjectDto shape matches server — change with backend together. RISK: High — core data model.

/**
 * Semester API client wrappers.
 */

import { apiFetch } from "@/lib/api/client";

export type SemesterDto = {
  id: string;
  label: string;
  yearLevel: number;
  startDate: string;
  endDate: string;
  skippedWeeks: number[];
  archivedAt?: string | null;
  createdAt: string;
};

export type SubjectDto = {
  id: string;
  semesterId: string;
  courseCode: string;
  courseCodeNorm: string;
  title: string;
  units: string;
  prerequisite: string | null;
  effectivity: string | null;
  fieldOfStudy?: string | null;
  grading?: unknown;
  policies?: unknown;
  faculty?: unknown;
  syllabusSource?: string | null;
  syllabusAuthor?: string | null;
  syllabusPermission?: string | null;
  archivedAt: string | null;
  createdAt: string;
};

/** GET /api/semesters */
export function fetchSemesters() {
  return apiFetch<SemesterDto[]>("/api/semesters");
}

/** POST /api/semesters */
export function createSemester(body: {
  label: string;
  yearLevel: number;
  startDate: string;
  endDate: string;
  skippedWeeks?: number[];
}) {
  return apiFetch<SemesterDto>("/api/semesters", {
    method: "POST",
    body,
    idempotent: true,
  });
}

/** DELETE /api/semesters/:id — soft-archive into Account → Recently deleted (view-only). */
export function deleteSemester(id: string) {
  return apiFetch<{ ok: boolean }>(`/api/semesters/${id}`, {
    method: "DELETE",
  });
}

/** Alias for soft-archive (same endpoint as deleteSemester). */
export const archiveSemester = deleteSemester;

/** GET /api/semesters/:id/subjects */
export function fetchSubjects(semesterId: string) {
  return apiFetch<SubjectDto[]>(`/api/semesters/${semesterId}/subjects`);
}

/** POST /api/subjects */
export function createSubject(body: {
  semesterId: string;
  courseCode: string;
  title: string;
  units: number | string;
  prerequisite?: string | null;
  effectivity?: string | null;
  planWeeks?: Array<{ weekNumber: number; topic?: string | null }>;
  grading?: unknown;
  policies?: unknown;
  faculty?: unknown;
  outcomes?: Array<{
    kind: "PEO" | "PO" | "CO";
    code: string;
    description: string;
    position?: number;
  }>;
  assessments?: Array<{
    label: string;
    maxScore?: string | number | null;
    position?: number;
  }>;
  syllabusSource?: string | null;
  syllabusAuthor?: string | null;
  syllabusPermission?: string | null;
}) {
  return apiFetch<SubjectDto>("/api/subjects", {
    method: "POST",
    body,
    idempotent: true,
  });
}

/** GET /api/subjects/:id (detail) */
export function fetchSubject(id: string) {
  return apiFetch<SubjectDto & { outcomes: unknown[] }>(`/api/subjects/${id}`);
}

/** GET /api/me */
// WHAT: Current user profile — used by useLiveData bootstrap.
export function fetchMe() {
  return apiFetch<{
    id: string;
    email: string;
    name: string | null;
    timezone: string;
    currentStreak: number;
    longestStreak: number;
    lastActiveDate: string | null;
  }>("/api/me");
}
