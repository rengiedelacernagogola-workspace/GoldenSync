// WHAT: Validate batch score save array with per-row version.
// HOW: scoreItemSchema per assessmentId + score + version.
// SCREEN: Scores grid save.
// EDIT: Version field required for optimistic locking.
// KEEP: Match services/scores.ts upsert contract.
// RISK: Medium — invalid scores affect grade engine.

/**
 * Zod schemas — batch score upsert with optimistic versions (§7.5).
 */

import { z } from "zod";

export const scoreItemSchema = z.object({
  assessmentId: z.string().min(1),
  /** null = create path; number = expected current version. */
  version: z.number().int().min(1).nullable(),
  score: z.union([
    z.number().min(0).max(10_000),
    z.string().regex(/^\d+(\.\d{1,2})?$/),
    z.null(),
  ]),
  max: z.union([
    z.number().positive().max(10_000),
    z.string().regex(/^\d+(\.\d{1,2})?$/),
  ]),
});

// WHAT: Compares a score and a max that may be numbers or numeric strings.
// HOW: Turns a string into a number first. RISK: Low
function toNumber(value: number | string): number {
  return typeof value === "number" ? value : Number(value);
}

// WHAT: A score cannot be above its maximum. HOW: Refinement on the item; the message is shown on the score field. EDIT: Message text here. RISK: Medium — grade integrity.
export const scoreItemSchemaChecked = scoreItemSchema.refine(
  (item) => item.score === null || toNumber(item.score) <= toNumber(item.max),
  { message: "Score cannot be higher than the maximum.", path: ["score"] },
);

export const batchScoresSchema = z.object({
  items: z.array(scoreItemSchemaChecked).min(1).max(150),
  /** Offline queue original time — server maps streak day from this, not device "now". */
  clientActivityAt: z.string().min(1).max(40).optional(),
});

export type BatchScoresInput = z.infer<typeof batchScoresSchema>;
export type ScoreItemInput = z.infer<typeof scoreItemSchema>;
