// WHAT: Zod validation rules for all /api/attendance/* requests.
// HOW: Rejects unknown fields, invalid calendar dates, bad HH:mm times, end < start, or overly long notes.
// KEEP: Status values must match AttendanceStatus in prisma/contract.prisma. RISK: Medium.

import { z } from "zod";

export const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_HHMM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Verifies YYYY-MM-DD is a real calendar date (rejects e.g. 2026-02-31). */
export function isRealIsoDate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() + 1 === m &&
    dt.getUTCDate() === d
  );
}

export const attendanceStatusSchema = z.enum([
  "PRESENT",
  "ABSENT",
  "LATE",
  "EXCUSED",
]);

export type AttendanceStatusValue = z.infer<typeof attendanceStatusSchema>;

// WHAT: Request body schema for POST /api/attendance/records (student self-tracking).
// EDIT: Adjust note max length if needed. RISK: Medium.
export const createAttendanceRecordSchema = z
  .object({
    subjectId: z.string().trim().min(1, "Pick a subject."),
    date: z
      .string()
      .trim()
      .regex(ISO_DATE_RE, "Enter a valid date (YYYY-MM-DD).")
      .refine(isRealIsoDate, "Enter a real calendar date."),
    status: attendanceStatusSchema,
    timeIn: z
      .string()
      .trim()
      .regex(TIME_HHMM_RE, "Time in must be HH:mm.")
      .nullable()
      .optional(),
    timeOut: z
      .string()
      .trim()
      .regex(TIME_HHMM_RE, "Time out must be HH:mm.")
      .nullable()
      .optional(),
    note: z
      .string()
      .trim()
      .max(240, "Note must be 240 characters or fewer.")
      .nullable()
      .optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.timeIn && data.timeOut && data.timeOut < data.timeIn) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["timeOut"],
        message: "Time out must be on or after time in.",
      });
    }
  });

export type CreateAttendanceRecordInput = z.infer<
  typeof createAttendanceRecordSchema
>;
