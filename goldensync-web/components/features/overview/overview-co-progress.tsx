"use client";

// WHAT: Overview glance of CO pass count from calculator snapshot.
// SCREEN: Subject Overview, below course spec / above notes.
// HOW: estimateCoProgress → same engine as Grade Calculator; no second grade math.
// KEEP: Label as local Grade Calculator scores.
// RISK: Low.

/**
 * Overview CO passing progress panel.
 */

import { GraduationCap } from "lucide-react";
import * as React from "react";

import { Button, Card } from "@/components/core";
import type { EstimatedCoProgress } from "@/lib/domain/estimated-subject-grade";
import { cn } from "@/lib/utils";

export type OverviewCoProgressProps = {
  progress: EstimatedCoProgress | null;
  onOpenCalculator?: () => void;
  className?: string;
};

/** Compact CO pass rate from the calculator snapshot engine. */
export function OverviewCoProgress({
  progress,
  onOpenCalculator,
  className,
}: OverviewCoProgressProps) {
  const total = progress?.totalCount ?? 0;
  const passed = progress?.passedCount ?? 0;
  const hasScores = Boolean(progress?.hasScores);
  const ratePct =
    total > 0 && hasScores ? Math.round((passed / total) * 100) : 0;

  return (
    <Card
      hasHeader
      title="CO progress"
      className={cn("w-full min-w-0", className)}
      data-slot="gs-overview-co-progress"
      headerBadge={
        <span className="text-caption text-text-muted">Grade Calculator</span>
      }
      hasHeaderBadge
    >
      <div className="flex w-full min-w-0 flex-col gap-space-4">
        {!progress ? (
          <p className="text-body-sm text-text-secondary">
            No grading template yet. Open Grade Calculator after syncing or
            configuring grading.
          </p>
        ) : !hasScores ? (
          <p className="text-body-sm text-text-secondary">
            Enter scores in Grade Calculator to see which course outcomes are
            passing (60% threshold).
          </p>
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-space-3">
              <div className="flex flex-col gap-space-1">
                <span className="text-caption uppercase tracking-wide text-text-muted">
                  Outcomes passing
                </span>
                <p className="text-heading-md tabular-nums text-text-primary">
                  {passed} / {total}
                </p>
              </div>
              <div className="flex flex-col items-end gap-space-1">
                <span className="text-caption text-text-muted">
                  Estimated average
                </span>
                <p className="text-body-sm font-semibold tabular-nums text-text-primary">
                  {progress.percentLabel}
                  {progress.scaleLabel ? ` · ${progress.scaleLabel}` : ""}
                </p>
              </div>
            </div>

            <div
              className="h-2.5 w-full overflow-hidden rounded-full bg-bg-muted"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={ratePct}
              aria-label="Course outcomes passing rate"
            >
              <div
                className={cn(
                  "h-full rounded-full transition-[width,background-color] duration-300 ease-out",
                  passed === total && total > 0
                    ? "bg-brand-gold"
                    : "bg-status-error",
                )}
                style={{ width: `${ratePct}%` }}
              />
            </div>
          </>
        )}

        <p className="text-caption text-text-muted">
          Based on local Grade Calculator scores — not server grade records.
        </p>

        {onOpenCalculator ? (
          <div className="flex justify-end">
            <Button
              variant="Secondary"
              size="sm"
              onClick={onOpenCalculator}
              className="gap-space-2"
            >
              <GraduationCap className="size-3.5" aria-hidden />
              Open Grade Calculator
            </Button>
          </div>
        ) : null}
      </div>
    </Card>
  );
}
