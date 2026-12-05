// WHAT: Validate manual checklist item create/update/delete.
// HOW: Title length + optional done + optional dueDate (YYYY-MM-DD).
// SCREEN: Manual checklist CRUD forms.
// EDIT: Title max length (200).
// KEEP: Invariant I14 — no linkage to assessments.
// RISK: Low.

/**
 * Zod schemas — manual checklist (never feeds Calculator / I14).
 */

import { z } from "zod";

/** YYYY-MM-DD, empty string, or null — omit means “leave unchanged” on PATCH. */
const dueDateInput = z.union([
  z.null(),
  z.literal(""),
  z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "dueDate must be YYYY-MM-DD"),
]);

export const createManualChecklistSchema = z.object({
  /** Optional client UUID so offline creates / replays keep the same row id. */
  id: z.string().uuid().optional(),
  title: z
    .string()
    .trim()
    .min(1, "Checklist item title is required.")
    .max(200, "Checklist item title must be 200 characters or fewer."),
  detail: z
    .string()
    .trim()
    .max(2000, "Detail must be 2000 characters or fewer.")
    .default(""),
  dueDate: dueDateInput.optional(),
});

export const updateManualChecklistSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    detail: z.string().trim().max(2000).optional(),
    done: z.boolean().optional(),
    position: z.number().int().min(0).max(10_000).optional(),
    dueDate: dueDateInput.optional(),
  })
  .refine(
    (v) =>
      v.title !== undefined ||
      v.detail !== undefined ||
      v.done !== undefined ||
      v.position !== undefined ||
      v.dueDate !== undefined,
    { message: "At least one field is required." },
  );

export type CreateManualChecklistInput = z.infer<
  typeof createManualChecklistSchema
>;
export type UpdateManualChecklistInput = z.infer<
  typeof updateManualChecklistSchema
>;

/** Normalize API dueDate to YYYY-MM-DD or null. */
export function normalizeDueDateInput(
  value: string | null | undefined,
): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  return value;
}
