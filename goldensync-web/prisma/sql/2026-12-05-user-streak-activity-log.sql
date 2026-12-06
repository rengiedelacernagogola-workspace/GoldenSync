-- WHAT: User streak fields + ActivityLog (one qualifying day per user).
-- HOW: Idempotent ADD COLUMN / CREATE TABLE; Prisma-hashed index names from contract emit.
-- SCREEN: Schema only — streak UI still localStorage until a later step.
-- KEEP: Pair with contract.prisma ActivityLog + User timezone/currentStreak/longestStreak/lastActiveDate.
-- RISK: Medium — defaults backfill existing User rows; unique (userId, activityDate).

-- User streak columns (Composer contract has no @default — defaults live here)
ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "timezone" TEXT NOT NULL DEFAULT 'Asia/Manila';

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "currentStreak" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "longestStreak" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "lastActiveDate" TIMESTAMPTZ(3);

CREATE TABLE IF NOT EXISTS "ActivityLog" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "activityDate" TIMESTAMPTZ(3) NOT NULL,
  "type" TEXT NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "deletedAt" TIMESTAMPTZ(3),
  CONSTRAINT "ActivityLog_pkey" PRIMARY KEY ("id")
);

DO $$ BEGIN
  ALTER TABLE "ActivityLog"
    ADD CONSTRAINT "ActivityLog_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "ActivityLog"
    ADD CONSTRAINT "ActivityLog_userId_activityDate_key"
    UNIQUE ("userId", "activityDate");
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS "ActivityLog_userId_idx_a489d58a"
  ON "ActivityLog" ("userId");

CREATE INDEX IF NOT EXISTS "ActivityLog_deletedAt_idx_a39f721c"
  ON "ActivityLog" ("deletedAt");
