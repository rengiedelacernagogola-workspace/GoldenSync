-- WHAT: Subject.fieldOfStudy column (MAJOR | MINOR | null) with a CHECK constraint.
-- HOW: ADD COLUMN IF NOT EXISTS; CHECK added NOT VALID, COMMIT, then VALIDATE in its own block.
-- SCREEN: Subject card "Field of Study" row and the Edit subject form.
-- EDIT: Allowed values here and in lib/validation/subject.ts together.
-- KEEP: COMMIT before VALIDATE — same pattern as 2026-11-27-semester-year-level.sql.
-- RISK: Low — nullable column, no data rewrite.

ALTER TABLE "Subject" ADD COLUMN IF NOT EXISTS "fieldOfStudy" TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'subject_field_of_study_chk'
      AND conrelid = '"Subject"'::regclass
  ) THEN
    ALTER TABLE "Subject"
      ADD CONSTRAINT subject_field_of_study_chk
      CHECK ("fieldOfStudy" IN ('MAJOR', 'MINOR')) NOT VALID;
  END IF;
END $$;

-- Commit boundary so VALIDATE runs after ADD CONSTRAINT has committed.
COMMIT;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'subject_field_of_study_chk'
      AND conrelid = '"Subject"'::regclass
      AND NOT convalidated
  ) THEN
    ALTER TABLE "Subject" VALIDATE CONSTRAINT subject_field_of_study_chk;
  END IF;
END $$;
