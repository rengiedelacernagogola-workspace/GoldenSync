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

export type OpenSyllabusResyncDetail = {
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
