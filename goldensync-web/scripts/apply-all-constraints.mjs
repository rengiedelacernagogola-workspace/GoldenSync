#!/usr/bin/env node
// WHAT: Runs all `prisma/sql/*.sql` migrations in fixed order against Postgres (local or Neon).
// HOW: `pg` client + read each file listed in `files` array; skip missing with warn.
// SCREEN: N/A — ops script; enables DB features the app expects (constraints, grade scale, indexes).
// EDIT: Append new SQL filenames when adding migrations; keep order dependency-safe.
// KEEP: Use `DIRECT_URL` when available; scripts should stay idempotent (`IF NOT EXISTS`).
// RISK: High — wrong order or non-idempotent SQL can break production data.
/**
 * Apply SQL constraint scripts in order against DIRECT_URL / DATABASE_URL.
 * Safe to re-run if scripts use IF NOT EXISTS / idempotent DDL.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const url = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!url) {
  console.error("Missing DIRECT_URL / DATABASE_URL");
  process.exit(1);
}

const sqlDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../prisma/sql");

const files = [
  "2026-11-21-constraints-and-grade-scale.sql",
  "2026-11-21-plan-note-deleted-at.sql",
  "2026-11-21-plan-week-duplicate.sql",
  "2026-11-21-plan-week-editable.sql",
  "2026-11-23-checklist-item-unique.sql",
  "2026-11-23-grade-scale-confirm.sql",
  "2026-11-26-grade-scale-detailed.sql",
  "2026-11-26-missing-plan-indexes.sql",
  "2026-11-27-semester-year-level.sql",
  // WHAT: Speed indexes for purge cutoffs + Notes hub PlanNote filters (pair with contract.prisma @@index).
  "2026-11-27-perf-purge-and-notes-indexes.sql",
  // WHAT: My Schedule timetable table (ScheduleClass + ScheduleMode enum).
  "2026-11-28-schedule-class.sql",
  // WHAT: Optional dueAt on ManualChecklistItem (in-app reminders).
  "2026-11-29-manual-checklist-due-at.sql",
  // WHAT: ScheduleClass.colorKey for My Schedule 15-color picker.
  "2026-11-29-schedule-class-color-key.sql",
  // WHAT: Consent fields, ConsentRecord, SecurityIncident, syllabus attribution columns.
  "2026-11-29-legal-consent-and-incidents.sql",
  // WHAT: Student attendance tracking table (AttendanceRecord + AttendanceStatus enum).
  "011-attendance-tables.sql",
  // WHAT: Subject.fieldOfStudy (MAJOR | MINOR) for the subject card Field of Study row.
  "2026-12-04-subject-field-of-study.sql",
  // WHAT: AttendanceEvent table for the /attendance Event Tracker card.
  "2026-12-04-attendance-events.sql",
  // WHAT: Optional per-subject maxAllowedAbsences (1..30) for Attendance tracking.
  "2026-12-04-subject-max-absences.sql",
  // WHAT: Semester.archivedAt soft-archive for Account → Recently deleted (view-only).
  "2026-12-05-semester-archived-at.sql",
  // WHAT: Assessment/Score/ManualChecklistItem sync timestamps + soft-delete for PWA offline queue.
  "2026-12-05-sync-soft-delete-timestamps.sql",
  // WHAT: User streak fields + ActivityLog (unique per user/day) for server SSOT streak.
  "2026-12-05-user-streak-activity-log.sql",
];

const client = new pg.Client({
  connectionString: url,
  ssl: { rejectUnauthorized: false },
});

await client.connect();
try {
  for (const name of files) {
    const full = path.join(sqlDir, name);
    if (!fs.existsSync(full)) {
      console.warn(`skip missing ${name}`);
      continue;
    }
    const sql = fs.readFileSync(full, "utf8");
    process.stdout.write(`apply ${name}… `);
    await client.query(sql);
    console.log("ok");
  }
  console.log("All constraint scripts applied.");
} finally {
  await client.end();
}
