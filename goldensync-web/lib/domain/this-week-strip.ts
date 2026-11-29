// WHAT: Pure helpers for Dashboard “This week” strip copy.
// HOW: Combines getWeekState + schedule status; no I/O.
// SCREEN: Dashboard strip under top bar when semester has subjects.
// KEEP: Asia/Manila day/time via schedule helpers; planner needs YYYY-MM-DD.
// RISK: Low.

/**
 * Dashboard This-week strip — plan week + next class labels (PURE).
 */

/* Relative + .ts so node --test can load without path aliases. */
import { getWeekState, type PlannerPlanWeek } from "./planner.ts";
import {
  classStatusForNow,
  dayOfWeekFromDate,
  formatNextIn,
  nowMinutesInZone,
  pickNextClassId,
  SCHEDULE_DAY_LABELS,
  scheduleModeLabel,
  type ScheduleDayOfWeek,
  type ScheduleModeValue,
} from "./schedule.ts";

export type ThisWeekPlanSummary = {
  headline: string;
  detail: string | null;
};

export type ThisWeekClassSummary = {
  headline: string;
  detail: string | null;
};

export type ScheduleRowForStrip = {
  id: string;
  courseCode: string;
  courseTitle: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  location: string;
  mode: ScheduleModeValue;
};

/** YYYY-MM-DD for Asia/Manila “today”. */
export function manilaTodayISO(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const y = parts.find((p) => p.type === "year")?.value ?? "1970";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

/**
 * Plan week line for the strip from semester dates + plan weeks.
 */
export function summarizeThisWeekPlan(input: {
  startDateISO: string | null;
  endDateISO: string | null;
  planWeeks: PlannerPlanWeek[];
  subjectCode?: string;
  todayISO?: string;
  /** Semester skipped week numbers (holidays / no-class). */
  skippedWeeks?: readonly number[];
}): ThisWeekPlanSummary {
  const todayISO = input.todayISO ?? manilaTodayISO();
  if (!input.startDateISO || !input.endDateISO) {
    return {
      headline: "No semester dates",
      detail: "Set semester start and end to track study weeks.",
    };
  }
  if (input.planWeeks.length === 0) {
    return {
      headline: "No study weeks yet",
      detail: input.subjectCode
        ? `Open ${input.subjectCode} → Checklist Plan to generate weeks.`
        : "Generate study weeks from Checklist Plan.",
    };
  }

  const state = getWeekState(
    todayISO,
    {
      startDateISO: input.startDateISO.slice(0, 10),
      endDateISO: input.endDateISO.slice(0, 10),
      skippedWeeks: input.skippedWeeks ?? [],
    },
    input.planWeeks,
  );

  const codePrefix = input.subjectCode ? `${input.subjectCode} · ` : "";

  switch (state.kind) {
    case "BEFORE_START":
      return {
        headline: `${codePrefix}Starts in ${state.daysUntilStart ?? "—"} day(s)`,
        detail: state.nextTopic
          ? `Week 1 preview: ${state.nextTopic}`
          : "Semester has not started yet.",
      };
    case "AFTER_END":
      return {
        headline: `${codePrefix}Semester ended`,
        detail: "Past term — view only.",
      };
    case "NO_CLASS":
      return {
        headline: `${codePrefix}Week ${state.weekNumber ?? "—"} · No class`,
        detail: state.nextTopic
          ? `Next topic: ${state.nextTopic}`
          : "No upcoming topic scheduled.",
      };
    case "NO_PLAN_FOR_WEEK":
      return {
        headline: `${codePrefix}Week ${state.weekNumber ?? "—"}`,
        detail: "No topic scheduled for this week.",
      };
    case "NORMAL":
    default:
      return {
        headline: `${codePrefix}Week ${state.weekNumber ?? "—"}`,
        detail: state.topic?.trim() ? state.topic : "No topic listed.",
      };
  }
}

/**
 * Next / ongoing class for today from My Schedule rows.
 */
export function summarizeNextClass(
  rows: ScheduleRowForStrip[],
  now: Date = new Date(),
): ThisWeekClassSummary {
  if (rows.length === 0) {
    return {
      headline: "No classes scheduled",
      detail: "Add classes in My Schedule.",
    };
  }

  const dow = dayOfWeekFromDate(now);
  const nowMins = nowMinutesInZone(now);
  const today = rows.filter((r) => r.dayOfWeek === dow);

  if (today.length === 0) {
    const dayLabel = SCHEDULE_DAY_LABELS[dow as ScheduleDayOfWeek] ?? "Today";
    return {
      headline: `No classes ${dayLabel}`,
      detail: "Nothing on today’s timetable.",
    };
  }

  const ongoing = today.find((r) => {
    const st = classStatusForNow(r.startTime, r.endTime, nowMins);
    return st.kind === "ongoing";
  });
  if (ongoing) {
    return {
      headline: `Ongoing · ${ongoing.courseCode}`,
      detail: `${ongoing.startTime}–${ongoing.endTime} · ${scheduleModeLabel(ongoing.mode)}${
        ongoing.location.trim() ? ` · ${ongoing.location}` : ""
      }`,
    };
  }

  const nextId = pickNextClassId(today, nowMins);
  const next = nextId ? today.find((r) => r.id === nextId) : null;
  if (next) {
    const st = classStatusForNow(next.startTime, next.endTime, nowMins);
    const when =
      st.kind === "next" ? formatNextIn(st.minutesUntil) : "Next";
    return {
      headline: `${when} · ${next.courseCode}`,
      detail: `${next.startTime}–${next.endTime} · ${scheduleModeLabel(next.mode)}${
        next.location.trim() ? ` · ${next.location}` : ""
      }`,
    };
  }

  return {
    headline: "Classes finished today",
    detail: "No more classes on today’s timetable.",
  };
}
