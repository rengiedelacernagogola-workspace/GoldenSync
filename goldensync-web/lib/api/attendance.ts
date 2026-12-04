"use client";

// WHAT: Browser-side fetch helpers for all 5 /api/attendance/* endpoints.
// HOW: Calls our Next.js API routes and unwraps `{ data }` envelopes, throwing clear errors on failure.
// SCREEN: Used by /attendance components. RISK: Low.

import type { UpcomingHolidayDto } from "@/lib/domain/holidays-ph";
import type {
  AttendanceDayDto,
  AttendanceRecordDto,
  AttendanceRecordsLogDto,
  AttendanceSummaryDto,
  SubjectAttendanceDto,
} from "@/lib/services/attendance";
import type { AttendanceEventDto } from "@/lib/services/attendance-events";
import type { CreateAttendanceRecordInput } from "@/lib/validation/attendance";
import type { CreateAttendanceEventInput } from "@/lib/validation/attendance-events";

async function readJson<T>(res: Response): Promise<T> {
  const payload = (await res.json().catch(() => null)) as
    | { data?: T; error?: { message?: string } | string }
    | null;
  if (!res.ok) {
    const msg =
      typeof payload?.error === "string"
        ? payload.error
        : payload?.error?.message || `Request failed (${res.status})`;
    throw new Error(msg);
  }
  if (payload && "data" in payload && payload.data !== undefined) {
    return payload.data;
  }
  return payload as T;
}

export async function fetchAttendanceRecords(
  semester?: string,
): Promise<AttendanceRecordsLogDto> {
  const qs = new URLSearchParams();
  if (semester) qs.set("semester", semester);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const res = await fetch(`/api/attendance/records${suffix}`, {
    cache: "no-store",
  });
  return readJson<AttendanceRecordsLogDto>(res);
}

export async function fetchUpcomingHolidays(
  from?: string,
  limit = 5,
): Promise<UpcomingHolidayDto[]> {
  const qs = new URLSearchParams();
  if (from) qs.set("from", from);
  qs.set("limit", String(limit));
  const res = await fetch(`/api/attendance/holidays?${qs.toString()}`, {
    cache: "no-store",
  });
  return readJson<UpcomingHolidayDto[]>(res);
}

export async function fetchAttendanceSummary(filters?: {
  subjectId?: string;
  month?: string;
}): Promise<AttendanceSummaryDto> {
  const qs = new URLSearchParams();
  if (filters?.subjectId) qs.set("subjectId", filters.subjectId);
  if (filters?.month) qs.set("month", filters.month);
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const res = await fetch(`/api/attendance/summary${suffix}`, {
    cache: "no-store",
  });
  return readJson<AttendanceSummaryDto>(res);
}

export async function fetchAttendanceDay(
  date: string,
): Promise<AttendanceDayDto> {
  const qs = new URLSearchParams({ date });
  const res = await fetch(`/api/attendance/day?${qs.toString()}`, {
    cache: "no-store",
  });
  return readJson<AttendanceDayDto>(res);
}

export async function fetchSubjectAttendance(
  subjectId: string,
): Promise<SubjectAttendanceDto> {
  const res = await fetch(
    `/api/attendance/subject/${encodeURIComponent(subjectId)}`,
    { cache: "no-store" },
  );
  return readJson<SubjectAttendanceDto>(res);
}

export async function postAttendanceRecord(
  input: CreateAttendanceRecordInput,
): Promise<AttendanceRecordDto> {
  const idempotencyKey =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `att-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const res = await fetch("/api/attendance/records", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify(input),
  });
  return readJson<AttendanceRecordDto>(res);
}

export async function fetchAttendanceEvents(): Promise<AttendanceEventDto[]> {
  const res = await fetch("/api/attendance/events", {
    cache: "no-store",
  });
  return readJson<AttendanceEventDto[]>(res);
}

export async function postAttendanceEvent(
  input: CreateAttendanceEventInput,
): Promise<AttendanceEventDto> {
  const idempotencyKey =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `evt-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const res = await fetch("/api/attendance/events", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify(input),
  });
  return readJson<AttendanceEventDto>(res);
}

export async function deleteAttendanceEvent(
  id: string,
): Promise<{ id: string }> {
  const res = await fetch(`/api/attendance/events/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  return readJson<{ id: string }>(res);
}
