-- WHAT: Sync-ready createdAt/updatedAt/deletedAt on Assessment, Score, ManualChecklistItem.
-- HOW: Idempotent ADD COLUMN IF NOT EXISTS + Prisma-hashed index names; drop unhashed leftovers.
-- SCREEN: Prep for offline mutation queue + /api/sync LWW (steps 7–8). Services still hard-delete until later.
-- KEEP: Pair with contract.prisma. TIMESTAMPTZ(3) only (ORM DateTime). Do not rename Semester/Subject.archivedAt.
-- RISK: Medium — nullable deletedAt; NOT NULL timestamps backfilled via DEFAULT.

-- Assessment
ALTER TABLE "Assessment"
  ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE "Assessment"
  ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE "Assessment"
  ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMPTZ(3);

DROP INDEX IF EXISTS "Assessment_subjectId_deletedAt_idx";
DROP INDEX IF EXISTS "Assessment_deletedAt_idx";

CREATE INDEX IF NOT EXISTS "Assessment_subjectId_deletedAt_idx_38f6506c"
  ON "Assessment" ("subjectId", "deletedAt");

CREATE INDEX IF NOT EXISTS "Assessment_deletedAt_idx_a39f721c"
  ON "Assessment" ("deletedAt");

-- Score (updatedAt already exists)
ALTER TABLE "Score"
  ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE "Score"
  ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMPTZ(3);

DROP INDEX IF EXISTS "Score_deletedAt_idx";

CREATE INDEX IF NOT EXISTS "Score_deletedAt_idx_a39f721c"
  ON "Score" ("deletedAt");

-- ManualChecklistItem (createdAt/updatedAt already exist)
ALTER TABLE "ManualChecklistItem"
  ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMPTZ(3);

DROP INDEX IF EXISTS "ManualChecklistItem_subjectId_deletedAt_idx";
DROP INDEX IF EXISTS "ManualChecklistItem_deletedAt_idx";

CREATE INDEX IF NOT EXISTS "ManualChecklistItem_subjectId_deletedAt_idx_38f6506c"
  ON "ManualChecklistItem" ("subjectId", "deletedAt");

CREATE INDEX IF NOT EXISTS "ManualChecklistItem_deletedAt_idx_a39f721c"
  ON "ManualChecklistItem" ("deletedAt");
