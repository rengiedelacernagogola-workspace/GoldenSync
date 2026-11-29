-- WHAT: Per-class color key for My Schedule subject coloring (15-palette).
-- HOW: Add NOT NULL colorKey with default 'blue' for existing rows.
-- SCREEN: Class cards + Add/Edit color picker.
-- KEEP: Keys must match lib/domain/schedule-subject-color.ts. RISK: Medium.

ALTER TABLE "ScheduleClass"
  ADD COLUMN IF NOT EXISTS "colorKey" TEXT NOT NULL DEFAULT 'blue';
