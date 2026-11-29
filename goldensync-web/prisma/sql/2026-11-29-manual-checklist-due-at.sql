-- WHAT: Optional dueAt on ManualChecklistItem for in-app reminders.
-- HOW: Nullable timestamptz + index; idempotent ADD COLUMN IF NOT EXISTS.
-- SCREEN: Checklist Plan → My checklist; Notifications Upcoming.
-- KEEP: Pair with contract.prisma ManualChecklistItem.dueAt. Never feeds grade engine (I14).
-- RISK: Low — nullable column; run via apply-all-constraints.mjs.

ALTER TABLE "ManualChecklistItem"
  ADD COLUMN IF NOT EXISTS "dueAt" TIMESTAMPTZ(3);

CREATE INDEX IF NOT EXISTS "ManualChecklistItem_subjectId_dueAt_idx"
  ON "ManualChecklistItem" ("subjectId", "dueAt");
