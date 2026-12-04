-- WHAT: Creates AttendanceEvent table for the /attendance Event Tracker card.
-- HOW: Idempotent IF NOT EXISTS / DO DDL so re-running apply-all-constraints.mjs is always safe.
-- SCREEN: Powers /attendance Event Tracker card and Add Event floating glass modal.
-- KEEP: Must match AttendanceEvent in prisma/contract.prisma.
-- RISK: High — database schema; run via node --env-file=.env.local scripts/apply-all-constraints.mjs.

CREATE TABLE IF NOT EXISTS "AttendanceEvent" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "eventId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "purpose" TEXT NOT NULL,
  "mode" TEXT NOT NULL,
  "mandatory" BOOLEAN NOT NULL DEFAULT FALSE,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "deletedAt" TIMESTAMPTZ(3),
  CONSTRAINT "AttendanceEvent_pkey" PRIMARY KEY ("id")
);

DO $$ BEGIN
  ALTER TABLE "AttendanceEvent"
    ADD CONSTRAINT "AttendanceEvent_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "AttendanceEvent"
    ADD CONSTRAINT "AttendanceEvent_mode_chk"
    CHECK ("mode" IN ('ONLINE', 'OFFLINE')) NOT VALID;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "AttendanceEvent" VALIDATE CONSTRAINT "AttendanceEvent_mode_chk";

CREATE INDEX IF NOT EXISTS "AttendanceEvent_userId_deletedAt_idx"
  ON "AttendanceEvent" ("userId", "deletedAt");

CREATE INDEX IF NOT EXISTS "AttendanceEvent_userId_createdAt_idx"
  ON "AttendanceEvent" ("userId", "createdAt");

ALTER TABLE "AttendanceEvent" ADD COLUMN IF NOT EXISTS "eventDate" TEXT;
ALTER TABLE "AttendanceEvent" ADD COLUMN IF NOT EXISTS "startTime" TEXT;
ALTER TABLE "AttendanceEvent" ADD COLUMN IF NOT EXISTS "endTime" TEXT;
ALTER TABLE "AttendanceEvent" ADD COLUMN IF NOT EXISTS "location" TEXT;
