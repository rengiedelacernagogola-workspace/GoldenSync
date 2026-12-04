-- WHAT: Creates AttendanceStatus enum and AttendanceRecord table for student attendance tracking.
-- HOW: Idempotent DO/IF NOT EXISTS DDL so re-running apply-all-constraints.mjs is always safe.
-- SCREEN: Powers /attendance (Last Absent, Last Subject Attended, Total Absences by Subject).
-- KEEP: Must match AttendanceStatus and AttendanceRecord in prisma/contract.prisma.
-- RISK: High — database schema; run via npm run db:apply-constraints.

DO $$ BEGIN
  CREATE TYPE "AttendanceStatus" AS ENUM ('PRESENT', 'ABSENT', 'LATE', 'EXCUSED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "AttendanceRecord" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "subjectId" TEXT NOT NULL,
  "date" TEXT NOT NULL,
  "status" "AttendanceStatus" NOT NULL,
  "timeIn" TEXT,
  "timeOut" TEXT,
  "note" TEXT,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "deletedAt" TIMESTAMPTZ(3),
  CONSTRAINT "AttendanceRecord_pkey" PRIMARY KEY ("id")
);

DO $$ BEGIN
  ALTER TABLE "AttendanceRecord"
    ADD CONSTRAINT "AttendanceRecord_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "AttendanceRecord"
    ADD CONSTRAINT "AttendanceRecord_subjectId_fkey"
    FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS "AttendanceRecord_userId_date_idx"
  ON "AttendanceRecord" ("userId", "date");

CREATE INDEX IF NOT EXISTS "AttendanceRecord_userId_subjectId_idx"
  ON "AttendanceRecord" ("userId", "subjectId");

CREATE INDEX IF NOT EXISTS "AttendanceRecord_userId_deletedAt_idx"
  ON "AttendanceRecord" ("userId", "deletedAt");
