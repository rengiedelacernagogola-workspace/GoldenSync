-- WHAT: Semester.archivedAt for soft-archive into Account → Recently deleted (view-only).
-- HOW: ADD COLUMN IF NOT EXISTS as TIMESTAMPTZ; alter plain TIMESTAMP → TIMESTAMPTZ if needed.
-- SCREEN: Semester switcher Archive; Account archived semester rows.
-- KEEP: Idempotent. ORM DateTime maps to pg/timestamptz-date — plain TIMESTAMP(3) breaks decode.
-- RISK: Low — nullable column; active lists filter IS NULL.

ALTER TABLE "Semester" ADD COLUMN IF NOT EXISTS "archivedAt" TIMESTAMPTZ(3);

-- WHAT: Fix earlier TIMESTAMP(3) installs that caused archive 500 decode errors.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'Semester'
      AND column_name = 'archivedAt'
      AND udt_name = 'timestamp'
  ) THEN
    ALTER TABLE "Semester"
      ALTER COLUMN "archivedAt" TYPE TIMESTAMPTZ(3)
      USING "archivedAt" AT TIME ZONE 'UTC';
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "Semester_archivedAt_idx"
  ON "Semester" ("archivedAt");

CREATE INDEX IF NOT EXISTS "Semester_userId_archivedAt_idx"
  ON "Semester" ("userId", "archivedAt");
