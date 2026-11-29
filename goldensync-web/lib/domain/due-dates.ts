// WHAT: Pure helpers for optional due dates (YYYY-MM-DD ↔ display / urgency).
// HOW: No I/O; callers pass todayISO from Manila helpers.
// SCREEN: Manual checklist + in-app reminders.
// KEEP: Store as calendar date; avoid inventing times.
// RISK: Low.

/**
 * Due-date helpers for manual checklist / reminders.
 */

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidDueDateISO(value: string | null | undefined): boolean {
  if (!value) return false;
  if (!DATE_RE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y!, m! - 1, d!, 12, 0, 0));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m! - 1 &&
    dt.getUTCDate() === d
  );
}

/** Parse YYYY-MM-DD to Date at UTC noon (stable for date-only storage). */
export function dueDateISOToUtcNoon(iso: string): Date | null {
  if (!isValidDueDateISO(iso)) return null;
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1, d!, 12, 0, 0));
}

/** Format a Date/ISO string as YYYY-MM-DD in Asia/Manila. */
export function toDueDateISO(
  value: Date | string | null | undefined,
  timeZone = "Asia/Manila",
): string | null {
  if (value == null) return null;
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

export type DueUrgency = "overdue" | "today" | "soon" | "later" | "none";

/**
 * Classify due date vs todayISO (both YYYY-MM-DD).
 * soon = within `soonDays` inclusive after today.
 */
export function dueUrgency(
  dueDateISO: string | null | undefined,
  todayISO: string,
  soonDays = 7,
): DueUrgency {
  if (!dueDateISO || !isValidDueDateISO(dueDateISO) || !DATE_RE.test(todayISO)) {
    return "none";
  }
  if (dueDateISO < todayISO) return "overdue";
  if (dueDateISO === todayISO) return "today";
  const due = Date.parse(`${dueDateISO}T12:00:00.000Z`);
  const today = Date.parse(`${todayISO}T12:00:00.000Z`);
  const days = Math.round((due - today) / 86_400_000);
  if (days <= soonDays) return "soon";
  return "later";
}

export function formatDueLabel(
  dueDateISO: string | null | undefined,
  todayISO: string,
): string | null {
  if (!dueDateISO) return null;
  const u = dueUrgency(dueDateISO, todayISO);
  if (u === "overdue") return `Overdue · ${dueDateISO}`;
  if (u === "today") return `Due today · ${dueDateISO}`;
  if (u === "soon") return `Due ${dueDateISO}`;
  if (u === "later") return `Due ${dueDateISO}`;
  return null;
}
