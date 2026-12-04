// WHAT: Zod validation schema for Attendance Event Tracker creation (shared client + server).
// HOW: Rejects unknown fields, validates real calendar date, HH:mm times, and endTime >= startTime.
// SCREEN: Used by POST /api/attendance/events and the Event Tracker modal. RISK: Low.

import { z } from "zod";

import {
  ISO_DATE_RE,
  isRealIsoDate,
  TIME_HHMM_RE,
} from "@/lib/validation/attendance";

export const EVENT_MODES = ["ONLINE", "OFFLINE"] as const;
export type EventModeValue = (typeof EVENT_MODES)[number];

export const createAttendanceEventSchema = z
  .object({
    eventId: z
      .string()
      .trim()
      .min(1, "Event ID is required.")
      .max(64, "Event ID must be 64 characters or fewer."),
    name: z
      .string()
      .trim()
      .min(1, "Event name is required.")
      .max(160, "Event name must be 160 characters or fewer."),
    purpose: z
      .string()
      .trim()
      .min(1, "Purpose is required.")
      .max(500, "Purpose must be 500 characters or fewer."),
    mode: z.enum(EVENT_MODES),
    mandatory: z.boolean(),
    eventDate: z
      .string()
      .trim()
      .regex(ISO_DATE_RE, "Enter a valid date (YYYY-MM-DD).")
      .refine(isRealIsoDate, "Enter a real calendar date."),
    startTime: z
      .string()
      .trim()
      .regex(TIME_HHMM_RE, "Enter a valid start time (HH:mm)."),
    endTime: z
      .string()
      .trim()
      .regex(TIME_HHMM_RE, "Enter a valid end time (HH:mm)."),
    location: z
      .string()
      .trim()
      .min(1, "Location is required.")
      .max(200, "Location must be 200 characters or fewer."),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (
      TIME_HHMM_RE.test(data.startTime) &&
      TIME_HHMM_RE.test(data.endTime) &&
      data.endTime < data.startTime
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endTime"],
        message: "End time must be on or after start time.",
      });
    }
  });

export type CreateAttendanceEventInput = z.infer<
  typeof createAttendanceEventSchema
>;
