// WHAT: Window CustomEvents for global app modals / search.
// HOW: Dispatch from empty states / top bar; listeners in AppChrome.
// SCREEN: Cross-page open Add Subject, Search, Syllabus re-sync.
// RISK: Low.

/**
 * Shared browser events for app-wide overlays (mirror semester create).
 */

export const OPEN_ADD_SUBJECT_EVENT = "gs:open-add-subject";
export const OPEN_COMMAND_PALETTE_EVENT = "gs:open-command-palette";
export const OPEN_SYLLABUS_RESYNC_EVENT = "gs:open-syllabus-resync";
/** Hub pages: subject switcher selects without navigating to Overview. */
export const SUBJECT_SELECTED_EVENT = "gs:subject-selected";
export const PREFERRED_SUBJECT_STORAGE_KEY = "gs-preferred-subject-id";

export type OpenSyllabusResyncDetail = {
  subjectId: string;
};

export type SubjectSelectedDetail = {
  subjectId: string;
};

/** Open Add Subject modal from any page (requires AppChrome listener). */
export function openAddSubjectModal() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(OPEN_ADD_SUBJECT_EVENT));
}

/** Open in-app command search. */
export function openCommandPalette() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(OPEN_COMMAND_PALETTE_EVENT));
}

/** Open syllabus re-sync for a subject. */
export function openSyllabusResync(subjectId: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<OpenSyllabusResyncDetail>(OPEN_SYLLABUS_RESYNC_EVENT, {
      detail: { subjectId },
    }),
  );
}

/** Persist preferred subject and notify hub pages (dashboard stays put). */
export function emitSubjectSelected(subjectId: string) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(PREFERRED_SUBJECT_STORAGE_KEY, subjectId);
  } catch {
    /* private mode / quota — event still fires */
  }
  window.dispatchEvent(
    new CustomEvent<SubjectSelectedDetail>(SUBJECT_SELECTED_EVENT, {
      detail: { subjectId },
    }),
  );
}

/** Read preferred subject id from sessionStorage (hub selection). */
export function readPreferredSubjectId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return sessionStorage.getItem(PREFERRED_SUBJECT_STORAGE_KEY);
  } catch {
    return null;
  }
}
