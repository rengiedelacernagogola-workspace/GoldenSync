-- WHAT: Additive legal columns + ConsentRecord + SecurityIncident tables.
-- HOW: IF NOT EXISTS / ADD COLUMN IF NOT EXISTS — safe for live DBs with existing users.
-- SCREEN: Consent gate, Account privacy, syllabus attribution, incident logging.
-- KEEP: Pair with prisma/contract.prisma; list in apply-all-constraints.mjs.
-- RISK: High — run via apply-all-constraints against a backup-capable environment.

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "consentNoticeVersion" TEXT,
  ADD COLUMN IF NOT EXISTS "consentWithdrawnAt" TIMESTAMPTZ(3),
  ADD COLUMN IF NOT EXISTS "ageBand" TEXT,
  ADD COLUMN IF NOT EXISTS "optionalUpdatesAt" TIMESTAMPTZ(3);

ALTER TABLE "Subject"
  ADD COLUMN IF NOT EXISTS "syllabusSource" TEXT,
  ADD COLUMN IF NOT EXISTS "syllabusAuthor" TEXT,
  ADD COLUMN IF NOT EXISTS "syllabusPermission" TEXT;

CREATE TABLE IF NOT EXISTS "ConsentRecord" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "noticeVersion" TEXT NOT NULL,
  "purpose" TEXT NOT NULL,
  "granted" BOOLEAN NOT NULL,
  "ageBand" TEXT,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ConsentRecord_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "ConsentRecord_userId_createdAt_idx"
  ON "ConsentRecord" ("userId", "createdAt");

CREATE INDEX IF NOT EXISTS "ConsentRecord_userId_purpose_idx"
  ON "ConsentRecord" ("userId", "purpose");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'ConsentRecord_userId_fkey'
  ) THEN
    ALTER TABLE "ConsentRecord"
      ADD CONSTRAINT "ConsentRecord_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "SecurityIncident" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "summary" TEXT NOT NULL,
  "status" TEXT NOT NULL,
  "evidenceNote" TEXT,
  "reportedAt" TIMESTAMPTZ(3),
  "metadata" JSON,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SecurityIncident_pkey" PRIMARY KEY ("id")
);

-- Align existing installs that created metadata as JSONB with the Prisma Json contract.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'SecurityIncident'
      AND column_name = 'metadata'
      AND udt_name = 'jsonb'
  ) THEN
    ALTER TABLE "SecurityIncident"
      ALTER COLUMN "metadata" TYPE JSON
      USING "metadata"::text::json;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "SecurityIncident_createdAt_idx"
  ON "SecurityIncident" ("createdAt");

CREATE INDEX IF NOT EXISTS "SecurityIncident_status_idx"
  ON "SecurityIncident" ("status");
