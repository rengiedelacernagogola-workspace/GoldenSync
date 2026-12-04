import "server-only";

// WHAT: Server-side CRUD for the /attendance Event Tracker card.
// HOW: Always scopes by userId and soft-deletes via deletedAt.
// SCREEN: Powers /api/attendance/events and /api/attendance/events/[id].
// RISK: High — authenticated database reads/writes.

import { db } from "@/lib/db";
import { notFound } from "@/lib/http/errors";
import type {
  CreateAttendanceEventInput,
  EventModeValue,
} from "@/lib/validation/attendance-events";

export type AttendanceEventDto = {
  id: string;
  eventId: string;
  name: string;
  purpose: string;
  mode: EventModeValue;
  mandatory: boolean;
  eventDate: string | null;
  startTime: string | null;
  endTime: string | null;
  location: string | null;
  createdAt: string;
};

function toDto(row: {
  id: string;
  eventId: string;
  name: string;
  purpose: string;
  mode: string;
  mandatory: boolean;
  eventDate?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  location?: string | null;
  createdAt: Date | string;
}): AttendanceEventDto {
  return {
    id: row.id,
    eventId: row.eventId,
    name: row.name,
    purpose: row.purpose,
    mode: row.mode === "ONLINE" ? "ONLINE" : "OFFLINE",
    mandatory: Boolean(row.mandatory),
    eventDate: row.eventDate ?? null,
    startTime: row.startTime ?? null,
    endTime: row.endTime ?? null,
    location: row.location ?? null,
    createdAt:
      row.createdAt instanceof Date
        ? row.createdAt.toISOString()
        : String(row.createdAt),
  };
}

export async function listAttendanceEvents(
  userId: string,
): Promise<AttendanceEventDto[]> {
  const rows = await db.orm.public.AttendanceEvent.where({ userId }).all();
  return rows
    .filter((r) => r.deletedAt == null)
    .sort((a, b) => {
      const ta = a.createdAt instanceof Date ? a.createdAt.getTime() : Date.parse(String(a.createdAt));
      const tb = b.createdAt instanceof Date ? b.createdAt.getTime() : Date.parse(String(b.createdAt));
      return tb - ta;
    })
    .map(toDto);
}

export async function createAttendanceEvent(
  userId: string,
  input: CreateAttendanceEventInput,
): Promise<AttendanceEventDto> {
  const created = await db.orm.public.AttendanceEvent.create({
    userId,
    eventId: input.eventId,
    name: input.name,
    purpose: input.purpose,
    mode: input.mode,
    mandatory: input.mandatory,
    eventDate: input.eventDate,
    startTime: input.startTime,
    endTime: input.endTime,
    location: input.location,
  });
  return toDto(created);
}

export async function deleteAttendanceEvent(
  userId: string,
  id: string,
): Promise<{ id: string }> {
  const rows = await db.orm.public.AttendanceEvent.where({ id, userId }).all();
  const existing = rows.find((r) => r.deletedAt == null);
  if (!existing) throw notFound("Event not found");

  await db.orm.public.AttendanceEvent.where({ id, userId }).update({
    deletedAt: new Date(),
  });
  return { id };
}
