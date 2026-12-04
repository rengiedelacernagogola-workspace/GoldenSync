import "server-only";

// WHAT: Server-side database queries and mutations for the Attendance feature.
// HOW: Always filters by userId (ownership) and deletedAt === null (soft delete).
// SCREEN: Powers /attendance summary, day modal, subject absence log, and Log Attendance modal.
// EDIT: Change DEFAULT_MAX_ALLOWED_ABSENCES if your school uses a different cap.
// KEEP: Never query AttendanceRecord or Subject without verifying userId ownership.
// RISK: High — database reads/writes for authenticated users.

import { db } from "@/lib/db";
import { notFound } from "@/lib/http/errors";
import type {
  AttendanceStatusValue,
  CreateAttendanceRecordInput,
} from "@/lib/validation/attendance";

// WHAT: Default max absences before a subject is flagged "At Risk" (PH 20% rule ≈ 3 absences).
// EDIT: Raise or lower this number to change the red warning threshold. RISK: Low.
export const DEFAULT_MAX_ALLOWED_ABSENCES = 3;

export type AttendanceSummaryDto = {
  last_absent: {
    date: string;
    subject_id: string;
    subject: string;
    time: string | null;
  } | null;
  last_attended: {
    subject_id: string;
    subject: string;
    date: string;
    time_range: string | null;
    status: Lowercase<AttendanceStatusValue>;
    note: string | null;
  } | null;
  total_absences: number;
  by_subject: Array<{
    subject_id: string;
    code: string;
    name: string;
    semester: string;
    absences: number;
    max_allowed: number;
    at_risk: boolean;
  }>;
};

export type AttendanceDayDto = {
  date: string;
  total_classes: number;
  total_present: number;
  records: Array<{
    id: string;
    subject_id: string;
    subject: string;
    status: Lowercase<AttendanceStatusValue>;
    time_in: string | null;
    time_out: string | null;
    note: string | null;
  }>;
  summary_label: string;
};

export type SubjectAttendanceDto = {
  subject: {
    id: string;
    code: string;
    name: string;
  };
  total_absent: number;
  max_allowed: number;
  absences: Array<{
    id: string;
    date: string;
    time: string | null;
    note: string | null;
  }>;
};

export type AttendanceRecordLogItemDto = {
  id: string;
  subject_id: string;
  subject: string;
  semester: string;
  date: string;
  status: Lowercase<AttendanceStatusValue>;
  time_in: string | null;
  time_out: string | null;
  note: string | null;
};

export type AttendanceRecordsLogDto = {
  semesters: string[];
  records: AttendanceRecordLogItemDto[];
};

export type AttendanceRecordDto = {
  id: string;
  subjectId: string;
  date: string;
  status: Lowercase<AttendanceStatusValue>;
  timeIn: string | null;
  timeOut: string | null;
  note: string | null;
};

function formatTimeRange(
  timeIn: string | null | undefined,
  timeOut: string | null | undefined,
): string | null {
  if (timeIn && timeOut) return `${timeIn} – ${timeOut}`;
  if (timeIn) return timeIn;
  if (timeOut) return timeOut;
  return null;
}

function normalizeStatus(raw: unknown): Lowercase<AttendanceStatusValue> {
  const s = String(raw ?? "PRESENT").toLowerCase();
  if (s === "absent" || s === "late" || s === "excused") return s;
  return "present";
}

async function loadOwnedSubjects(userId: string) {
  const semesters = await db.orm.public.Semester.where({ userId }).all();
  const semLabelById = new Map(semesters.map((s) => [s.id, s.label]));
  const subjectMap = new Map<
    string,
    {
      id: string;
      code: string;
      name: string;
      semester: string;
      maxAllowedAbsences: number | null;
    }
  >();

  for (const sem of semesters) {
    const subjects = await db.orm.public.Subject.where({
      semesterId: sem.id,
    }).all();
    for (const subj of subjects) {
      if (subj.archivedAt) continue;
      subjectMap.set(subj.id, {
        id: subj.id,
        code: subj.courseCode,
        name: subj.title,
        semester: semLabelById.get(sem.id) ?? "",
        maxAllowedAbsences: subj.maxAllowedAbsences ?? null,
      });
    }
  }
  return subjectMap;
}

// WHAT: Loads the signed-in student's full attendance summary across all active subjects.
// HOW: Fetches active subjects (via Semester ownership) and non-deleted AttendanceRecord rows, then aggregates.
// RISK: High — user-scoped DB query.
export async function getAttendanceSummary(
  userId: string,
  options?: { subjectId?: string; month?: string },
): Promise<AttendanceSummaryDto> {
  const subjectMap = await loadOwnedSubjects(userId);
  const allRows = await db.orm.public.AttendanceRecord.where({ userId }).all();
  const filterSubjectId = options?.subjectId?.trim() || "";
  const filterMonth = options?.month?.trim() || "";
  const records = allRows
    .filter((r) => {
      if (r.deletedAt) return false;
      if (filterSubjectId && r.subjectId !== filterSubjectId) return false;
      if (filterMonth && !r.date.startsWith(filterMonth)) return false;
      return true;
    })
    .sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return String(b.createdAt).localeCompare(String(a.createdAt));
    });

  const absenceCountBySubject = new Map<string, number>();
  let totalAbsences = 0;
  let lastAbsent: AttendanceSummaryDto["last_absent"] = null;
  let lastAttended: AttendanceSummaryDto["last_attended"] = null;

  for (const rec of records) {
    const subj = subjectMap.get(rec.subjectId);
    if (!subj) continue;
    const status = normalizeStatus(rec.status);
    const label = `${subj.code} – ${subj.name}`;

    if (status === "absent") {
      totalAbsences += 1;
      absenceCountBySubject.set(
        subj.id,
        (absenceCountBySubject.get(subj.id) ?? 0) + 1,
      );
      if (!lastAbsent) {
        lastAbsent = {
          date: rec.date,
          subject_id: subj.id,
          subject: label,
          time: rec.timeIn ?? null,
        };
      }
    }

    if (!lastAttended && (status === "present" || status === "late")) {
      lastAttended = {
        subject_id: subj.id,
        subject: label,
        date: rec.date,
        time_range: formatTimeRange(rec.timeIn, rec.timeOut),
        status,
        note: rec.note ?? null,
      };
    }
  }

  const bySubject = Array.from(subjectMap.values())
    .map((subj) => {
      const absences = absenceCountBySubject.get(subj.id) ?? 0;
      const maxAllowed =
        subj.maxAllowedAbsences ?? DEFAULT_MAX_ALLOWED_ABSENCES;
      return {
        subject_id: subj.id,
        code: subj.code,
        name: subj.name,
        semester: subj.semester,
        absences,
        max_allowed: maxAllowed,
        at_risk: absences >= maxAllowed,
      };
    })
    .sort((a, b) => b.absences - a.absences || a.code.localeCompare(b.code));

  return {
    last_absent: lastAbsent,
    last_attended: lastAttended,
    total_absences: totalAbsences,
    by_subject: bySubject,
  };
}

// WHAT: Loads all attendance entries for one calendar date (YYYY-MM-DD).
// SCREEN: Shown inside the Last Absent detail modal ("X / Y present"). RISK: High.
export async function getAttendanceDay(
  userId: string,
  date: string,
): Promise<AttendanceDayDto> {
  const subjectMap = await loadOwnedSubjects(userId);
  const rows = await db.orm.public.AttendanceRecord.where({
    userId,
    date,
  }).all();

  const mapped = rows
    .filter((r) => !r.deletedAt)
    .sort((a, b) => (a.timeIn ?? "").localeCompare(b.timeIn ?? ""))
    .map((r) => {
      const subj = subjectMap.get(r.subjectId);
      return {
        id: r.id,
        subject_id: r.subjectId,
        subject: subj ? `${subj.code} – ${subj.name}` : r.subjectId,
        status: normalizeStatus(r.status),
        time_in: r.timeIn ?? null,
        time_out: r.timeOut ?? null,
        note: r.note ?? null,
      };
    });

  const totalClasses = mapped.length;
  const totalPresent = mapped.filter(
    (r) => r.status === "present" || r.status === "late",
  ).length;
  const hasAbsent = mapped.some((r) => r.status === "absent");

  const summaryLabel =
    totalClasses === 0
      ? "No classes logged on this date"
      : !hasAbsent
        ? `${totalPresent}/${totalClasses} present — No record of absent`
        : `${totalPresent}/${totalClasses} present`;

  return {
    date,
    total_classes: totalClasses,
    total_present: totalPresent,
    records: mapped,
    summary_label: summaryLabel,
  };
}

// WHAT: Loads all absence entries for a single subject owned by the student.
// SCREEN: Opened when tapping a subject row in Total Absences. RISK: High.
export async function getSubjectAttendance(
  userId: string,
  subjectId: string,
): Promise<SubjectAttendanceDto> {
  const subjectMap = await loadOwnedSubjects(userId);
  const subject = subjectMap.get(subjectId);
  if (!subject) {
    throw notFound("Subject not found.");
  }

  const rows = await db.orm.public.AttendanceRecord.where({
    userId,
    subjectId,
  }).all();

  const absences = rows
    .filter((r) => !r.deletedAt && normalizeStatus(r.status) === "absent")
    .sort((a, b) => b.date.localeCompare(a.date));

  return {
    subject: {
      id: subject.id,
      code: subject.code,
      name: subject.name,
    },
    total_absent: absences.length,
    max_allowed: subject.maxAllowedAbsences ?? DEFAULT_MAX_ALLOWED_ABSENCES,
    absences: absences.map((a) => ({
      id: a.id,
      date: a.date,
      time: a.timeIn ?? null,
      note: a.note ?? null,
    })),
  };
}

// WHAT: Saves a new student self-tracked attendance entry in the database.
// HOW: Verifies the subject belongs to the signed-in user before inserting. RISK: High.
export async function getAttendanceRecords(
  userId: string,
  semester?: string,
): Promise<AttendanceRecordsLogDto> {
  const subjectMap = await loadOwnedSubjects(userId);
  const allRecords = await db.orm.public.AttendanceRecord.where({
    userId,
  }).all();

  const semesterSet = new Set<string>();
  for (const subj of subjectMap.values()) {
    if (subj.semester) semesterSet.add(subj.semester);
  }

  const normalizedSemester = semester?.trim() || "";
  const records: AttendanceRecordLogItemDto[] = [];

  for (const r of allRecords) {
    const subj = subjectMap.get(r.subjectId);
    const semLabel = subj?.semester ?? "";
    if (semLabel) semesterSet.add(semLabel);
    if (normalizedSemester && semLabel !== normalizedSemester) continue;
    records.push({
      id: r.id,
      subject_id: r.subjectId,
      subject: subj ? `${subj.code} – ${subj.name}` : "Unknown subject",
      semester: semLabel,
      date: r.date,
      status: normalizeStatus(r.status),
      time_in: r.timeIn ?? null,
      time_out: r.timeOut ?? null,
      note: r.note ?? null,
    });
  }

  records.sort((a, b) => {
    const dateCmp = b.date.localeCompare(a.date);
    if (dateCmp !== 0) return dateCmp;
    return (b.time_in ?? "").localeCompare(a.time_in ?? "");
  });

  return {
    semesters: Array.from(semesterSet),
    records,
  };
}

export async function createAttendanceRecord(
  userId: string,
  input: CreateAttendanceRecordInput,
): Promise<AttendanceRecordDto> {
  const subjectMap = await loadOwnedSubjects(userId);
  if (!subjectMap.has(input.subjectId)) {
    throw notFound("Subject not found.");
  }

  const created = await db.orm.public.AttendanceRecord.create({
    userId,
    subjectId: input.subjectId,
    date: input.date,
    status: input.status,
    timeIn: input.timeIn ?? null,
    timeOut: input.timeOut ?? null,
    note: input.note ?? null,
  });

  return {
    id: created.id,
    subjectId: created.subjectId,
    date: created.date,
    status: normalizeStatus(created.status),
    timeIn: created.timeIn ?? null,
    timeOut: created.timeOut ?? null,
    note: created.note ?? null,
  };
}

// WHAT: Aggregates daily attendance contributions between `from` and `to` (YYYY-MM-DD).
// HOW: Counts non-deleted AttendanceRecord entries (PRESENT, LATE, EXCUSED) per date; omits zero days.
// SCREEN: Powers the 53x7 ContributionGraph heatmap on /attendance.
// KEEP: Missing dates mean 0 contributions — never send zero values over the wire. RISK: High.
export async function getAttendanceHeatmap(
  userId: string,
  from: string,
  to: string,
): Promise<Record<string, number>> {
  const rows = await db.orm.public.AttendanceRecord.where({ userId }).all();
  const counts: Record<string, number> = {};

  for (const row of rows) {
    if (row.deletedAt) continue;
    if (row.date < from || row.date > to) continue;
    const status = normalizeStatus(row.status);
    if (status === "absent") continue;
    counts[row.date] = (counts[row.date] ?? 0) + 1;
  }

  return counts;
}
