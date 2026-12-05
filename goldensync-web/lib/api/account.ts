// WHAT: Browser helpers for archived subjects list and account export download.
// HOW: Most calls use apiFetch; export uses raw fetch for file blob + filename header.
// RISK: Medium — export touches user data; auth is enforced on server.

/**
 * Account API client — archived subjects history + export download.
 */

import { apiFetch } from "@/lib/api/client";
import type { SubjectDto } from "@/lib/api/semesters";

export type ArchivedSubjectDto = SubjectDto & {
  semesterLabel: string;
};

export type ArchivedSemesterDto = {
  id: string;
  label: string;
  yearLevel: number;
  yearLevelName: string;
  archivedAt: string;
};

/** GET /api/me/archived-subjects */
// WHAT: List soft-deleted subjects (with semester label) for Account history UI.
export function fetchArchivedSubjects() {
  return apiFetch<ArchivedSubjectDto[]>("/api/me/archived-subjects");
}

/** GET /api/me/archived-semesters */
// WHAT: Soft-archived semesters for Account → Recently deleted (view-only).
export function fetchArchivedSemesters() {
  return apiFetch<ArchivedSemesterDto[]>("/api/me/archived-semesters");
}

/** DELETE /api/me — wipe account after email confirmation. */
export async function deleteAccount(confirmEmail: string): Promise<void> {
  await apiFetch<null>("/api/me", {
    method: "DELETE",
    body: { confirmEmail },
  });
}

/** GET /api/me/export — download account JSON. */
// WHAT: Download JSON backup — returns filename + Blob for save-as in browser.
export async function downloadAccountExport(): Promise<{
  filename: string;
  blob: Blob;
}> {
  const res = await fetch("/api/me/export", {
    method: "GET",
    credentials: "same-origin",
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    let message = res.statusText;
    try {
      const json = (await res.json()) as {
        error?: { message?: string };
      };
      if (json.error?.message) message = json.error.message;
    } catch {
      /* ignore */
    }
    throw new Error(message || "Export failed.");
  }
  const disposition = res.headers.get("Content-Disposition") ?? "";
  const match = /filename="([^"]+)"/.exec(disposition);
  const filename = match?.[1] ?? "goldensync-account-export.json";
  const blob = await res.blob();
  return { filename, blob };
}
