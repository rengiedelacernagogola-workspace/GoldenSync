// WHAT: Validate create/update/delete bodies for plan notes.
// HOW: Zod title/content length limits.
// SCREEN: /notes composer and library.
// EDIT: Max title/content lengths.
// KEEP: Pair with services/plan-notes.ts pin rules.
// RISK: Low.

/**
 * Zod schemas — plan notes (All notes library).
 */

import { z } from "zod";

// WHAT: Messages shown under the note title/body fields.
// EDIT: Keep the numbers in sync with the limits below.
const NOTE_TITLE_MAX = 200;
const NOTE_BODY_MAX = 20_000;
const titleField = z
  .string()
  .trim()
  .min(1, "Title and body are required.")
  .max(NOTE_TITLE_MAX, `Title must be ${NOTE_TITLE_MAX} characters or fewer.`);
const bodyField = z
  .string()
  .trim()
  .min(1, "Title and body are required.")
  .max(NOTE_BODY_MAX, `Note body must be ${NOTE_BODY_MAX.toLocaleString("en-US")} characters or fewer.`);

export const createPlanNoteSchema = z.object({
  title: titleField,
  topic: z.string().trim().max(200, "Topic must be 200 characters or fewer.").default(""),
  body: bodyField,
  importance: z.number().int().min(1).max(3).optional(),
  pinned: z.boolean().optional(),
});

export const updatePlanNoteSchema = z
  .object({
    title: titleField.optional(),
    topic: z.string().trim().max(200, "Topic must be 200 characters or fewer.").optional(),
    body: bodyField.optional(),
    importance: z.number().int().min(1).max(3).optional(),
    pinned: z.boolean().optional(),
    archived: z.boolean().optional(),
    deleted: z.boolean().optional(),
  })
  .refine(
    (v) =>
      v.title !== undefined ||
      v.topic !== undefined ||
      v.body !== undefined ||
      v.importance !== undefined ||
      v.pinned !== undefined ||
      v.archived !== undefined ||
      v.deleted !== undefined,
    { message: "At least one field is required." },
  );

export type CreatePlanNoteInput = z.infer<typeof createPlanNoteSchema>;
export type UpdatePlanNoteInput = z.infer<typeof updatePlanNoteSchema>;
