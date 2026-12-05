// WHAT: Validate full learning plan replace payload (many week rows).
// HOW: Zod array of weeks with status enum and text fields.
// SCREEN: Learning plan save.
// EDIT: limits.MAX_PLAN_WEEKS alignment.
// KEEP: Allows duplicate weekNumber — product rule.
// RISK: Medium — large payloads can stress API.

/**
 * Zod schemas — plan week replace set (editable Learning Plan).
 * Same weekNumber may appear many times (multiple topics in one week).
 */

import { z } from "zod";

import { limits } from "../config/limits.ts";

export const planWeekStatusSchema = z.enum([
  "Not started",
  "In progress",
  "Done",
  "No class",
]);

const weekNumberMsg = `Each week needs a number from ${limits.MIN_PLAN_WEEK}–${limits.MAX_PLAN_WEEKS}.`;

export const planWeekItemSchema = z.object({
  weekNumber: z
    .number({ error: weekNumberMsg })
    .int(weekNumberMsg)
    .min(limits.MIN_PLAN_WEEK, weekNumberMsg)
    .max(limits.MAX_PLAN_WEEKS, weekNumberMsg),
  position: z.number().int().min(0).max(limits.MAX_PLAN_ENTRIES).optional(),
  topic: z.string().trim().max(500, "Topic must be 500 characters or fewer.").nullable().optional(),
  outcome: z.string().trim().max(200, "Outcome must be 200 characters or fewer.").nullable().optional(),
  activities: z.string().trim().max(500, "Activities must be 500 characters or fewer.").nullable().optional(),
  status: planWeekStatusSchema.optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
});

/** Full replace of plan rows (duplicate weekNumbers allowed). */
export const replacePlanSchema = z.object({
  weeks: z.array(planWeekItemSchema).max(limits.MAX_PLAN_ENTRIES),
});

export type ReplacePlanInput = z.infer<typeof replacePlanSchema>;
export type PlanWeekItemInput = z.infer<typeof planWeekItemSchema>;
export type PlanWeekStatusInput = z.infer<typeof planWeekStatusSchema>;
