// WHAT: Validate checklist toggle API body (week number, done flag).
// HOW: toggleChecklistSchema for POST handlers.
// SCREEN: Checklist UI week toggles.
// EDIT: weekNumber range via limits.MIN_PLAN_WEEK / MAX_PLAN_WEEKS.
// KEEP: Must match checklist service toggle signature.
// RISK: Low.

/**
 * Zod schemas — checklist week toggle (architecture Appendix B).
 */

import { z } from "zod";

import { limits } from "../config/limits.ts";

export const toggleChecklistSchema = z.object({
  weekNumber: z
    .number()
    .int()
    .min(limits.MIN_PLAN_WEEK)
    .max(limits.MAX_PLAN_WEEKS),
  done: z.boolean(),
  /** When set, only this PlanWeek row’s status is synced (multi-topic weeks). */
  planWeekId: z.string().min(1).optional(),
});

export type ToggleChecklistInput = z.infer<typeof toggleChecklistSchema>;
