import "server-only";

// WHAT: Compose in-app reminders for the signed-in user (dues + next class).
// HOW: Load schedule + manual checklist dues across active subjects.
// SCREEN: Notifications menu Upcoming.
// KEEP: Computed only — do not write ActivityEvent rows.
// RISK: Medium — multi-subject reads.

/**
 * In-app reminders service — owner-scoped upcoming list.
 */

import { getTodayManilaISO } from "@/lib/time/manila";
import { db } from "@/lib/db";
import {
  buildClassReminder,
  buildDueReminders,
  mergeReminders,
  type ReminderItem,
} from "@/lib/domain/in-app-reminders";
import { toDueDateISO } from "@/lib/domain/due-dates";
import { listScheduleClasses } from "@/lib/services/schedule";

export type { ReminderItem };

/** Upcoming dues + next class for the bell menu. */
export async function listRemindersForUser(
  userId: string,
): Promise<ReminderItem[]> {
  const todayISO = getTodayManilaISO();

  const schedule = await listScheduleClasses(userId);
  const classReminder = buildClassReminder(
    schedule.map((r) => ({
      id: r.id,
      courseCode: r.courseCode,
      courseTitle: r.courseTitle,
      dayOfWeek: r.dayOfWeek,
      startTime: r.startTime,
      endTime: r.endTime,
      location: r.location,
      mode: r.mode,
    })),
  );

  const semesters = await db.orm.public.Semester.where({ userId })
    .include("subjects", (subjects) =>
      subjects
        .where((s) => s.archivedAt.isNull())
        .include("manualChecklist"),
    )
    .all();

  const duesInput = [];
  for (const semester of semesters) {
    for (const subject of semester.subjects ?? []) {
      for (const item of subject.manualChecklist ?? []) {
        duesInput.push({
          id: item.id,
          subjectId: subject.id,
          courseCode: subject.courseCode,
          title: item.title,
          dueDateISO: toDueDateISO(item.dueAt ?? null),
          done: item.done,
        });
      }
    }
  }

  const dues = buildDueReminders(duesInput, todayISO, 7);
  return mergeReminders(dues, classReminder, 12);
}
