// WHAT: Pure in-app reminder list from dues + next class (no push/email).
// HOW: Compose dueUrgency + schedule summaries; caller fetches data.
// SCREEN: Notifications menu Upcoming section.
// KEEP: Do not pushActivity on load — computed only.
// RISK: Low.

/**
 * In-app reminders — computed upcoming items for the bell menu.
 */

import {
  dueUrgency,
  formatDueLabel,
  type DueUrgency,
} from "./due-dates.ts";
import {
  summarizeNextClass,
  type ScheduleRowForStrip,
  type ThisWeekClassSummary,
} from "./this-week-strip.ts";

export type ReminderKind = "due" | "class";

export type ReminderItem = {
  id: string;
  kind: ReminderKind;
  title: string;
  detail: string;
  href: string | null;
  urgency: DueUrgency | "class";
  sortKey: string;
};

export type ManualDueInput = {
  id: string;
  subjectId: string;
  courseCode?: string;
  title: string;
  dueDateISO: string | null;
  done: boolean;
};

/**
 * Build due reminders for incomplete manual items with due dates.
 * Includes overdue, today, and soon (≤ soonDays).
 */
export function buildDueReminders(
  items: ManualDueInput[],
  todayISO: string,
  soonDays = 7,
): ReminderItem[] {
  const out: ReminderItem[] = [];
  for (const item of items) {
    if (item.done) continue;
    const urgency = dueUrgency(item.dueDateISO, todayISO, soonDays);
    if (urgency !== "overdue" && urgency !== "today" && urgency !== "soon") {
      continue;
    }
    const label = formatDueLabel(item.dueDateISO, todayISO) ?? item.dueDateISO;
    out.push({
      id: `due-${item.id}`,
      kind: "due",
      title: item.title,
      detail: [item.courseCode, label].filter(Boolean).join(" · "),
      href: `/subjects/${item.subjectId}/checklist-plan`,
      urgency,
      sortKey: `${urgencyRank(urgency)}:${item.dueDateISO}:${item.id}`,
    });
  }
  return out.sort((a, b) => a.sortKey.localeCompare(b.sortKey));
}

function urgencyRank(u: DueUrgency): string {
  if (u === "overdue") return "0";
  if (u === "today") return "1";
  if (u === "soon") return "2";
  if (u === "later") return "3";
  return "9";
}

/** Next/ongoing class as a single reminder when schedule has something today. */
export function buildClassReminder(
  rows: ScheduleRowForStrip[],
  now: Date = new Date(),
): ReminderItem | null {
  const summary: ThisWeekClassSummary = summarizeNextClass(rows, now);
  if (
    /no classes scheduled/i.test(summary.headline) ||
    /no classes /i.test(summary.headline) ||
    /finished today/i.test(summary.headline)
  ) {
    return null;
  }
  return {
    id: "class-next",
    kind: "class",
    title: summary.headline,
    detail: summary.detail ?? "My Schedule",
    href: "/my-schedule",
    urgency: "class",
    sortKey: "1.5:class",
  };
}

/** Merge due + class reminders (class slotted near today dues). */
export function mergeReminders(
  dues: ReminderItem[],
  classReminder: ReminderItem | null,
  limit = 12,
): ReminderItem[] {
  const all = classReminder ? [...dues, classReminder] : [...dues];
  return all.sort((a, b) => a.sortKey.localeCompare(b.sortKey)).slice(0, limit);
}
