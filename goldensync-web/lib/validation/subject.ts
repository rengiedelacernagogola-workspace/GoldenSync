// WHAT: Validate subject create, patch, and delete-confirm payloads.
// HOW: Zod including nested plan week preview on create.
// SCREEN: Subject forms and delete confirmation modal.
// EDIT: Field max lengths and courseCode rules.
// KEEP: Align with lib/services/subjects.ts expectations.
// RISK: Medium — weak validation → corrupt subject rows.

/**
 * Zod schemas — subject create / patch / delete confirm.
 */

import { z } from "zod";

import { limits } from "../config/limits.ts";

const createPlanWeekSchema = z.object({
  weekNumber: z
    .number()
    .int()
    .min(limits.MIN_PLAN_WEEK)
    .max(limits.MAX_PLAN_WEEKS),
  topic: z.string().trim().max(500).nullable().optional(),
});

const createOutcomeSchema = z.object({
  kind: z.enum(["PEO", "PO", "CO"]),
  code: z.string().trim().min(1).max(24),
  description: z.string().trim().max(500),
  position: z.number().int().min(0).max(500).optional(),
});

const createAssessmentSeedSchema = z.object({
  label: z.string().trim().min(1).max(120),
  maxScore: z
    .union([z.number().positive().max(1000), z.string().regex(/^\d+(\.\d{1,2})?$/)])
    .nullable()
    .optional(),
  position: z.number().int().min(0).max(500).optional(),
});

export const syllabusAttributionSchema = z.object({
  syllabusSource: z.string().trim().max(200).optional().nullable(),
  syllabusAuthor: z.string().trim().max(200).optional().nullable(),
  syllabusPermission: z.string().trim().max(200).optional().nullable(),
});

// WHAT: Units must be a positive number, up to 30, with at most 2 decimals when sent as text.
// HOW: Shared by create and patch. The message is shown under the Units field.
// EDIT: Max 30 and the decimal pattern here. KEEP: Matches the server limit.
// RISK: Medium — the text branch now also rejects "0" and values above 30 (was accepted before).
const unitsSchema = z.union(
  [
    z.number().positive().max(30),
    z
      .string()
      .regex(/^\d+(\.\d{1,2})?$/)
      .refine((v) => Number(v) > 0 && Number(v) <= 30),
  ],
  "Units must be a positive number, up to 30.",
);

// WHAT: Step 1 (Basics) fields of the Add Subject form, as typed in the form (strings).
// HOW: Same rules as createSubjectSchema for these fields. Blank units shows "Units is required.".
// EDIT: Keep in sync with createSubjectSchema. KEEP: Units rule is unitsSchema above.
// RISK: Low
export const subjectBasicsSchema = z.object({
  courseCode: z
    .string()
    .trim()
    .min(1, "Subject code is required.")
    .max(32, "Subject code must be 32 characters or fewer."),
  title: z
    .string()
    .trim()
    .min(1, "Title is required.")
    .max(200, "Title must be 200 characters or fewer."),
  units: z
    .string()
    .trim()
    .min(1, "Units is required.")
    .regex(/^\d+(\.\d{1,2})?$/, "Units must be a positive number, up to 30.")
    .refine((v) => Number(v) > 0 && Number(v) <= 30, {
      message: "Units must be a positive number, up to 30.",
    }),
  prerequisite: z
    .string()
    .trim()
    .max(200, "Prerequisite must be 200 characters or fewer.")
    .nullable()
    .optional(),
  effectivity: z
    .string()
    .trim()
    .max(120, "Effectivity must be 120 characters or fewer.")
    .nullable()
    .optional(),
});

// WHAT: Instructor/faculty info saved on a subject (title, name, college, consultation, contact hours).
// HOW: Same shape as FacultyInfo in lib/domain/faculty.ts. The name allows letters (any language), spaces, and . ' - only; no digits.
// EDIT: Name rule and length limits here. Limits marked ASSUMED are not yet confirmed by the owner.
// KEEP: Must match FacultyInfo and serializeFaculty in lib/domain/faculty.ts.
// RISK: Medium — stored as JSON; existing saved names are not changed.
const personNamePattern = /^\p{L}[\p{L} .'-]*$/u;

const HOURS_MESSAGE = "Contact hours must be zero or a positive number.";

export const facultyInputSchema = z.object({
  title: z.enum(["Mr", "Ms", ""], { error: "Choose Mr, Ms, or leave blank." }),
  // ASSUMED: 200 characters, matching the other text fields in this file.
  name: z
    .string()
    .trim()
    .max(200, "Instructor name must be 200 characters or fewer.")
    .refine((v) => v === "" || personNamePattern.test(v), {
      message: "Name can use letters, spaces, and . ' - only (no digits).",
    }),
  // ASSUMED: 200 characters.
  college: z.string().trim().max(200, "College must be 200 characters or fewer."),
  // ASSUMED: 200 characters.
  consultation: z
    .string()
    .trim()
    .max(200, "Consultation time must be 200 characters or fewer."),
  // ASSUMED: no upper limit; must be zero or more.
  estimatedContactHours: z
    .number({ error: HOURS_MESSAGE })
    .min(0, HOURS_MESSAGE)
    .nullable(),
});

export const createSubjectSchema = z.object({
  semesterId: z.string().min(1),
  courseCode: z
    .string()
    .trim()
    .min(1, "Course code is required.")
    .max(32, "Course code must be 32 characters or fewer."),
  title: z
    .string()
    .trim()
    .min(1, "Subject name is required.")
    .max(200, "Subject name must be 200 characters or fewer."),
  units: unitsSchema,
  prerequisite: z
    .string()
    .trim()
    .max(200, "Prerequisite must be 200 characters or fewer.")
    .nullable()
    .optional(),
  effectivity: z
    .string()
    .trim()
    .max(120, "Effectivity must be 120 characters or fewer.")
    .nullable()
    .optional(),
  /** Optional syllabus-extracted weeks; always merged onto a semester skeleton. */
  planWeeks: z.array(createPlanWeekSchema).max(30).optional(),
  /** Optional Sync-found JSON / child rows — omit when empty (manual create). */
  grading: z.unknown().optional(),
  policies: z.unknown().optional(),
  faculty: facultyInputSchema.nullable().optional(),
  outcomes: z.array(createOutcomeSchema).max(150).optional(),
  assessments: z.array(createAssessmentSeedSchema).max(150).optional(),
  syllabusSource: z.string().trim().max(200).optional().nullable(),
  syllabusAuthor: z.string().trim().max(200).optional().nullable(),
  syllabusPermission: z.string().trim().max(200).optional().nullable(),
});

export const patchSubjectSchema = z
  .object({
    courseCode: z
      .string()
      .trim()
      .min(1, "Course code is required.")
      .max(32, "Course code must be 32 characters or fewer.")
      .optional(),
    title: z
      .string()
      .trim()
      .min(1, "Subject name is required.")
      .max(200, "Subject name must be 200 characters or fewer.")
      .optional(),
    units: unitsSchema.optional(),
    prerequisite: z
      .string()
      .trim()
      .max(200, "Prerequisite must be 200 characters or fewer.")
      .nullable()
      .optional(),
    effectivity: z
      .string()
      .trim()
      .max(120, "Effectivity must be 120 characters or fewer.")
      .nullable()
      .optional(),
    /** Major or minor subject; null clears the value. */
    fieldOfStudy: z.enum(["MAJOR", "MINOR"]).nullable().optional(),
  maxAllowedAbsences: z.number().int().min(1).max(30).nullable().optional(),
    grading: z.unknown().optional(),
    policies: z.unknown().optional(),
    faculty: facultyInputSchema.nullable().optional(),
    syllabusSource: z.string().trim().max(200).nullable().optional(),
    syllabusAuthor: z.string().trim().max(200).nullable().optional(),
    syllabusPermission: z.string().trim().max(200).nullable().optional(),
    /** Offline queue original time for streak day (calculator score writes). */
    clientActivityAt: z.string().min(1).max(40).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, {
    message: "At least one field is required.",
  });

export const deleteSubjectSchema = z.object({
  confirmCourseCode: z.string().trim().min(1),
});

export type CreateSubjectInput = z.infer<typeof createSubjectSchema>;
export type PatchSubjectInput = z.infer<typeof patchSubjectSchema>;
export type DeleteSubjectInput = z.infer<typeof deleteSubjectSchema>;
