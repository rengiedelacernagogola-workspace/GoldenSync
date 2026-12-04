-- WHAT: Adds optional per-subject maxAllowedAbsences column to Subject.
-- HOW: Idempotent ALTER TABLE + CHECK (1..30) so re-running apply-all-constraints.mjs is always safe.
-- SCREEN: Used by /attendance Absences by Subject modal to customize allowed absences per subject.
-- KEEP: Must match Subject.maxAllowedAbsences in prisma/contract.prisma. RISK: High.

ALTER TABLE "Subject" ADD COLUMN IF NOT EXISTS "maxAllowedAbsences" INTEGER;

DO $$ BEGIN
  ALTER TABLE "Subject"
    ADD CONSTRAINT "subject_max_allowed_absences_chk"
    CHECK ("maxAllowedAbsences" IS NULL OR ("maxAllowedAbsences" >= 1 AND "maxAllowedAbsences" <= 30)) NOT VALID;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "Subject" VALIDATE CONSTRAINT "subject_max_allowed_absences_chk";
