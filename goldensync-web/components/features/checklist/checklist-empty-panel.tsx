"use client";

// WHAT: Empty state when a live subject has zero plan weeks on Checklist Plan.
// SCREEN: Icon, copy, "Generate study weeks" button.
// HOW: ensurePlanSkeleton(subjectId) then onGenerated refreshes parent data.
// KEEP: Never shows seed ITE weeks — live subjects only.

/**
 * Empty checklist plan for live subjects with no PlanWeek rows yet.
 * FLOW: Generate skeleton from semester dates, then edit on Checklist Plan.
 */

import { CalendarRange, ListChecks } from "lucide-react";
import * as React from "react";

import { Button } from "@/components/core/button";
import { ensurePlanSkeleton } from "@/lib/api/subjects";
import { cn } from "@/lib/utils";

export interface ChecklistEmptyPanelProps {
  subjectId: string;
  onGenerated?: () => void;
  className?: string;
}

/** Live-subject empty state — never shows seed ITE weeks. */
export function ChecklistEmptyPanel({
  subjectId,
  onGenerated,
  className,
}: ChecklistEmptyPanelProps) {
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // WHAT: Calls API to create week rows from semester dates; shows error on failure.
  async function handleGenerate() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await ensurePlanSkeleton(subjectId);
      onGenerated?.();
    } catch {
      setError("Could not generate weeks. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      data-slot="gs-checklist-empty"
      className={cn(
        "flex w-full flex-col items-center justify-center gap-space-4 px-space-6 py-space-8 text-center",
        className,
      )}
    >
      <div
        aria-hidden
        className="flex size-16 items-center justify-center text-text-muted"
      >
        <ListChecks className="size-16" strokeWidth={1.25} />
      </div>
      <div className="flex max-w-md flex-col gap-space-2">
        <h3 className="text-heading-sm text-text-primary">
          No study weeks yet
        </h3>
        <p className="text-body-sm text-text-muted">
          Generate a week skeleton from your semester dates, then add topics and
          set status to track progress. Syllabus upload fills topics when you
          add a subject from PDF.
        </p>
      </div>
      {error ? (
        <p className="text-body-sm text-status-error">{error}</p>
      ) : null}
      <Button
        variant="Primary"
        size="md"
        disabled={busy}
        onClick={() => {
          void handleGenerate();
        }}
      >
        <CalendarRange className="size-4" strokeWidth={1.75} />
        {busy ? "Generating…" : "Generate study weeks"}
      </Button>
    </div>
  );
}
