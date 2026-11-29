import "server-only";

/**
 * WHAT: CRUD for My Schedule classes — each row belongs to one signed-in user.
 * HOW: Always filter by userId; overlap + color uniqueness before create/update.
 * SCREEN: /my-schedule list and form Save.
 * EDIT: Overlap / color messages below. KEEP: Never query by id alone without userId.
 * RISK: High — database + ownership.
 */

import { normalizeCourseCode } from "@/lib/domain/course-code";
import {
  findOverlapConflict,
  type ScheduleModeValue,
} from "@/lib/domain/schedule";
import {
  isScheduleColorKey,
  type ScheduleColorKey,
} from "@/lib/domain/schedule-subject-color";
import { db } from "@/lib/db";
import { AppError, notFound } from "@/lib/http/errors";
import type {
  CreateScheduleClassInput,
  UpdateScheduleClassInput,
} from "@/lib/validation/schedule";

export type ScheduleClassDto = {
  id: string;
  courseCode: string;
  courseTitle: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  location: string;
  mode: ScheduleModeValue;
  colorKey: string;
  createdAt: string;
  updatedAt: string;
};

function toIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") return value;
  return String(value);
}

function mapRow(row: {
  id: string;
  courseCode: string;
  courseTitle: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  location: string;
  mode: unknown;
  colorKey?: unknown;
  createdAt: unknown;
  updatedAt: unknown;
}): ScheduleClassDto {
  const rawKey = typeof row.colorKey === "string" ? row.colorKey : "blue";
  return {
    id: row.id,
    courseCode: row.courseCode,
    courseTitle: row.courseTitle,
    dayOfWeek: row.dayOfWeek,
    startTime: row.startTime,
    endTime: row.endTime,
    location: row.location,
    mode: String(row.mode) as ScheduleModeValue,
    colorKey: isScheduleColorKey(rawKey) ? rawKey : "blue",
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
  };
}

/**
 * WHAT: List all schedule classes for the user (unsorted; UI sorts per day).
 */
export async function listScheduleClasses(
  userId: string,
): Promise<ScheduleClassDto[]> {
  const rows = await db.orm.public.ScheduleClass.where({ userId }).all();
  return rows.map(mapRow);
}

async function assertNoOverlap(
  userId: string,
  input: {
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    excludeId?: string;
  },
) {
  const rows = await db.orm.public.ScheduleClass.where({ userId }).all();
  const conflict = findOverlapConflict(input, rows.map(mapRow));
  if (conflict) {
    throw new AppError(
      "VALIDATION_FAILED",
      `Overlaps with ${conflict.courseCode} — ${conflict.courseTitle} (${conflict.startTime}–${conflict.endTime}).`,
    );
  }
}

/**
 * WHAT: Color must be unique among different course codes for this user.
 * HOW: Same normalized course may reuse the color; another course cannot.
 */
async function assertColorUniqueForCourse(
  userId: string,
  input: { courseCode: string; colorKey: string; excludeId?: string },
) {
  const colorKey = input.colorKey as ScheduleColorKey;
  if (!isScheduleColorKey(colorKey)) {
    throw new AppError("VALIDATION_FAILED", "Pick a valid schedule color.");
  }
  const norm = normalizeCourseCode(input.courseCode);
  const rows = await db.orm.public.ScheduleClass.where({ userId }).all();
  for (const row of rows) {
    if (input.excludeId && row.id === input.excludeId) continue;
    const rowKey =
      typeof (row as { colorKey?: unknown }).colorKey === "string"
        ? String((row as { colorKey: string }).colorKey)
        : "blue";
    if (rowKey !== colorKey) continue;
    if (normalizeCourseCode(row.courseCode) === norm) continue;
    throw new AppError(
      "VALIDATION_FAILED",
      `Color already used by ${row.courseCode}. Pick another.`,
    );
  }
}

/** Sync colorKey onto every class with the same course code for this user. */
async function syncColorForCourseCode(
  userId: string,
  courseCode: string,
  colorKey: string,
) {
  const norm = normalizeCourseCode(courseCode);
  const rows = await db.orm.public.ScheduleClass.where({ userId }).all();
  for (const row of rows) {
    if (normalizeCourseCode(row.courseCode) !== norm) continue;
    const current =
      typeof (row as { colorKey?: unknown }).colorKey === "string"
        ? String((row as { colorKey: string }).colorKey)
        : "";
    if (current === colorKey) continue;
    await db.orm.public.ScheduleClass.where({ id: row.id, userId }).update({
      colorKey,
    });
  }
}

/**
 * WHAT: Create one class after overlap + color uniqueness checks.
 */
export async function createScheduleClass(
  userId: string,
  input: CreateScheduleClassInput,
): Promise<ScheduleClassDto> {
  await assertNoOverlap(userId, input);
  await assertColorUniqueForCourse(userId, {
    courseCode: input.courseCode,
    colorKey: input.colorKey,
  });
  const created = await db.orm.public.ScheduleClass.create({
    userId,
    courseCode: input.courseCode,
    courseTitle: input.courseTitle,
    dayOfWeek: input.dayOfWeek,
    startTime: input.startTime,
    endTime: input.endTime,
    location: input.location,
    mode: input.mode,
    colorKey: input.colorKey,
  });
  await syncColorForCourseCode(userId, input.courseCode, input.colorKey);
  const refreshed = await db.orm.public.ScheduleClass.where({
    id: created.id,
    userId,
  }).first();
  return mapRow(refreshed ?? created);
}

/**
 * WHAT: Update owned class; 404 if missing or not owned.
 */
export async function updateScheduleClass(
  userId: string,
  id: string,
  input: UpdateScheduleClassInput,
): Promise<ScheduleClassDto> {
  const existing = await db.orm.public.ScheduleClass.where({
    id,
    userId,
  }).first();
  if (!existing) throw notFound();

  await assertNoOverlap(userId, { ...input, excludeId: id });
  await assertColorUniqueForCourse(userId, {
    courseCode: input.courseCode,
    colorKey: input.colorKey,
    excludeId: id,
  });

  await db.orm.public.ScheduleClass.where({ id, userId }).update({
    courseCode: input.courseCode,
    courseTitle: input.courseTitle,
    dayOfWeek: input.dayOfWeek,
    startTime: input.startTime,
    endTime: input.endTime,
    location: input.location,
    mode: input.mode,
    colorKey: input.colorKey,
  });

  await syncColorForCourseCode(userId, input.courseCode, input.colorKey);

  const updated = await db.orm.public.ScheduleClass.where({
    id,
    userId,
  }).first();
  if (!updated) throw notFound();
  return mapRow(updated);
}

/**
 * WHAT: Delete owned class; no-op 404 if missing.
 */
export async function deleteScheduleClass(
  userId: string,
  id: string,
): Promise<void> {
  const existing = await db.orm.public.ScheduleClass.where({
    id,
    userId,
  }).first();
  if (!existing) throw notFound();
  await db.orm.public.ScheduleClass.where({ id, userId }).delete();
}
