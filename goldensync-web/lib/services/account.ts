import "server-only";

// WHAT: GDPR-style account JSON export and delete with Clerk + local DB.
// HOW: exportAccount walks owned data; deleteAccount validates email + blobs + Clerk.
// SCREEN: Settings → export / delete account.
// EDIT: Delete cascade order — data loss if wrong.
// KEEP: deleteAccountSchema confirmation from validation/account.ts.
// RISK: High — authentication + database + irreversible delete.

/**
 * Account export + delete (architecture §6.6 / Appendix B).
 */

import { clerkClient } from "@clerk/nextjs/server";

import { db } from "@/lib/db";
import { AppError, notFound, validationFailed } from "@/lib/http/errors";
import { getSubjectDetailForUser } from "@/lib/queries/subjects";
import { deleteUserIngestBlobs } from "@/lib/services/blob-cleanup";
import { mapSemester } from "@/lib/services/mappers";
import type { DeleteAccountInput } from "@/lib/validation/account";

/** Full owned-data export for GET /api/me/export. */
export async function exportAccount(userId: string) {
  const user = await db.orm.public.User.where({ id: userId }).first();
  if (!user) throw notFound();

  const semesters = await db.orm.public.Semester.where({ userId }).all();
  const semesterDtos = [];

  for (const sem of semesters) {
    const subjects = await db.orm.public.Subject.where({
      semesterId: sem.id,
    }).all();
    const subjectDetails = [];
    for (const sub of subjects) {
      subjectDetails.push(await getSubjectDetailForUser(userId, sub.id));
    }
    semesterDtos.push({
      ...mapSemester(sem),
      subjects: subjectDetails,
    });
  }

  const jobs = await db.orm.public.IngestJob.where({ userId }).all();
  const schedule = await db.orm.public.ScheduleClass.where({ userId }).all();
  const activities = await db.orm.public.ActivityEvent.where({ userId }).all();
  const drafts = await db.orm.public.Draft.where({ userId }).all();
  const consentRecords = await db.orm.public.ConsentRecord.where({
    userId,
  }).all();

  const notesBySubject: Record<string, unknown[]> = {};
  for (const sem of semesterDtos) {
    for (const sub of sem.subjects as { id: string }[]) {
      const notes = await db.orm.public.PlanNote.where({
        subjectId: sub.id,
      }).all();
      notesBySubject[sub.id] = notes.map((n) => ({
        id: n.id,
        title: n.title,
        topic: n.topic,
        body: n.body,
        importance: n.importance,
        pinned: n.pinned,
        archivedAt: n.archivedAt,
        deletedAt: n.deletedAt,
        savedAt: n.savedAt,
        createdAt: n.createdAt,
      }));
    }
  }

  return {
    exportedAt: new Date().toISOString(),
    notice: {
      clerkHeldFields:
        "Profile photo, password, and optional birthday live in Clerk (unsafeMetadata.birthday), not in this JSON.",
      localStorageHint:
        "Live calculator scores are stored on each subject as grading.calculatorScores (included in subject export). Demo/local cache keys may still exist in the browser.",
    },
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      consentAt: user.consentAt,
      consentNoticeVersion: user.consentNoticeVersion,
      consentWithdrawnAt: user.consentWithdrawnAt,
      ageBand: user.ageBand,
      optionalUpdatesAt: user.optionalUpdatesAt,
      createdAt: user.createdAt,
    },
    consentRecords: consentRecords.map((r) => ({
      id: r.id,
      noticeVersion: r.noticeVersion,
      purpose: r.purpose,
      granted: r.granted,
      ageBand: r.ageBand,
      createdAt: r.createdAt,
    })),
    semesters: semesterDtos,
    planNotesBySubjectId: notesBySubject,
    schedule: schedule.map((c) => ({
      id: c.id,
      courseCode: c.courseCode,
      courseTitle: c.courseTitle,
      dayOfWeek: c.dayOfWeek,
      startTime: c.startTime,
      endTime: c.endTime,
      location: c.location,
      mode: String(c.mode),
      colorKey: c.colorKey,
      createdAt: c.createdAt,
    })),
    activities: activities.map((a) => ({
      id: a.id,
      kind: a.kind,
      title: a.title,
      detail: a.detail,
      entity: a.entity,
      entityId: a.entityId,
      readAt: a.readAt,
      createdAt: a.createdAt,
    })),
    drafts: drafts.map((d) => ({
      id: d.id,
      kind: d.kind,
      payload: d.payload,
      updatedAt: d.updatedAt,
      expiresAt: d.expiresAt,
    })),
    ingestJobs: jobs.map((j) => ({
      id: j.id,
      status: String(j.status),
      blobPathname: j.blobPathname,
      errorCode: j.errorCode,
      createdAt: j.createdAt,
    })),
  };
}

/**
 * Delete local data + blobs + Clerk user after email confirmation.
 * FLOW: confirm email → audit → blob cleanup → delete User (cascade) → Clerk deleteUser.
 */
export async function deleteAccount(
  userId: string,
  clerkUserId: string,
  input: DeleteAccountInput,
): Promise<void> {
  const user = await db.orm.public.User.where({ id: userId }).first();
  if (!user) throw notFound();

  if (input.confirmEmail.toLowerCase() !== user.email.toLowerCase()) {
    throw validationFailed("confirmEmail does not match the account email.");
  }

  const blobResult = await deleteUserIngestBlobs(userId);

  await db.orm.public.AuditLog.create({
    userId,
    action: "account.delete",
    entity: "User",
    entityId: userId,
    metadata: {
      via: "api",
      blobAttempted: blobResult.attempted,
      blobDeleted: blobResult.deleted,
      blobErrors: blobResult.errors,
    },
  });

  await db.orm.public.User.where({ id: userId }).delete();

  try {
    const client = await clerkClient();
    await client.users.deleteUser(clerkUserId);
  } catch (err) {
    throw new AppError(
      "INTERNAL",
      "Local data removed but Clerk user delete failed.",
      { err: err instanceof Error ? err.message : String(err) },
    );
  }
}
