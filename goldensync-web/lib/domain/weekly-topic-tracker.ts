/**
 * WHAT: Pure logic and localStorage persistence for the Weekly Syllabus Topic Tracker.
 * HOW: Computes each week's effective status from its subtopics or Skip/No Class override, and locks every week until the previous week is Done, Skip, or No Class.
 * SCREEN: Powers the top progress bar, expandable subtopic checklists, Skip/No Class + Undo, and locked week rows in EditablePlanTable.
 * EDIT: Adjust status rules in isUnlockingStatus or computeEffectiveWeekStatus below.
 * KEEP: Week 1 (index 0) must always stay unlocked; localStorage reads/writes must stay safe when window is undefined.
 * RISK: Low — pure client-side helper and localStorage state.
 */

export type TrackerWeekStatus =
  | "NOT_STARTED"
  | "IN_PROGRESS"
  | "DONE"
  | "SKIP"
  | "NO_CLASS";

export type WeekSubtopic = {
  id: string;
  title: string;
  done: boolean;
};

export type WeekTrackerMeta = {
  subtopics: WeekSubtopic[];
  /** True when the user explicitly marked this week as Skip. */
  skipped?: boolean;
  /** Saved status before Skip or No Class so Undo can restore it. */
  previousStatus?: TrackerWeekStatus;
};

export type WeekTrackerStore = Record<string, WeekTrackerMeta>;

const STORAGE_PREFIX = "gs:week-tracker:";

/**
 * WHAT: Checks whether a week's status counts as completed to unlock the next week.
 * HOW: Only Done, Skip, and No Class unlock the following week. RISK: Low.
 */
export function isUnlockingStatus(status: TrackerWeekStatus): boolean {
  return status === "DONE" || status === "SKIP" || status === "NO_CLASS";
}

/**
 * WHAT: Computes a week's effective tracker status following strict completion rules.
 * HOW: Skip and No Class take priority; otherwise if subtopics exist, all checked = DONE, some checked = IN_PROGRESS, none = NOT_STARTED; otherwise uses manualStatus.
 * RISK: Low.
 */
export function computeEffectiveWeekStatus(
  manualStatus: TrackerWeekStatus,
  meta?: WeekTrackerMeta,
): TrackerWeekStatus {
  if (meta?.skipped || manualStatus === "SKIP") return "SKIP";
  if (manualStatus === "NO_CLASS") return "NO_CLASS";

  const subs = meta?.subtopics ?? [];
  if (subs.length > 0) {
    const doneCount = subs.filter((s) => s.done).length;
    if (doneCount === subs.length) return "DONE";
    if (doneCount > 0) return "IN_PROGRESS";
    return "NOT_STARTED";
  }

  return manualStatus;
}

/**
 * WHAT: Computes which week rows are unlocked in strict sequential order.
 * HOW: Week 1 (index 0) is always unlocked. Every later week is unlocked only when the previous week is both unlocked and Done, Skip, or No Class.
 * RISK: Low.
 */
export function computeUnlockedFlags(statuses: TrackerWeekStatus[]): boolean[] {
  const unlocked: boolean[] = [];
  for (let i = 0; i < statuses.length; i += 1) {
    if (i === 0) {
      unlocked.push(true);
    } else {
      unlocked.push(Boolean(unlocked[i - 1]) && isUnlockingStatus(statuses[i - 1]));
    }
  }
  return unlocked;
}

/**
 * WHAT: Loads saved subtopics, Skip flags, and Undo state for a subject from localStorage.
 * HOW: Reads JSON from `gs:week-tracker:<subjectId>` and falls back to `{}` on SSR or parse errors. RISK: Low.
 */
export function loadWeekTrackerMeta(subjectId: string): WeekTrackerStore {
  if (typeof window === "undefined" || !subjectId) return {};
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${subjectId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    return parsed as WeekTrackerStore;
  } catch {
    return {};
  }
}

/**
 * WHAT: Saves subtopics, Skip flags, and Undo state for a subject to localStorage so they survive page refreshes.
 * RISK: Low.
 */
export function saveWeekTrackerMeta(
  subjectId: string,
  store: WeekTrackerStore,
): void {
  if (typeof window === "undefined" || !subjectId) return;
  try {
    window.localStorage.setItem(
      `${STORAGE_PREFIX}${subjectId}`,
      JSON.stringify(store),
    );
  } catch {
    /* Ignore quota / private-mode storage errors */
  }
}
