// WHAT: Validate full outcomes replace list (PEO/PO/CO).
// HOW: outcomeKindSchema + code/description per row.
// SCREEN: Outcomes save.
// EDIT: Array size limits if added.
// KEEP: Kind enum must match DB enum.
// RISK: Low.

/**
 * Zod schemas — outcome replace set (Phase 1).
 */

import { z } from "zod";

export const outcomeKindSchema = z.enum(["PEO", "PO", "CO"]);

export const outcomeItemSchema = z.object({
  kind: outcomeKindSchema,
  code: z
    .string()
    .trim()
    .min(1, "Each outcome needs a code.")
    .max(32, "Outcome code must be 32 characters or fewer."),
  description: z
    .string()
    .trim()
    .min(1, "Each outcome needs a description.")
    .max(500, "Outcome description must be 500 characters or fewer."),
  position: z.number().int().min(0).max(99),
});

/** Full replace of outcomes on a subject (max MAX_OUTCOMES). */
export const replaceOutcomesSchema = z.object({
  outcomes: z
    .array(outcomeItemSchema)
    .max(20, "You can save up to 20 outcomes in total."),
});

export type ReplaceOutcomesInput = z.infer<typeof replaceOutcomesSchema>;
export type OutcomeItemInput = z.infer<typeof outcomeItemSchema>;
