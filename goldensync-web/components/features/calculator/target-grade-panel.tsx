"use client";

// WHAT: Pick a target numerical grade → see needed scores on open activities.
// SCREEN: Grade Calculator, above CO score cards.
// HOW: planTargetGrade (same engine as snapshot); Apply fills blank your-score cells.
// KEEP: Does not overwrite entered scores; local suggestions only.
// RISK: Low.

/**
 * Target grade planner panel — inverse fill for open calculator tasks.
 */

import { Target } from "lucide-react";
import * as React from "react";

import { Banner, Button, Card } from "@/components/core";
import {
  formatPct,
  type CalculatorSnapshot,
} from "@/lib/domain/co-grade-calculator";
import {
  planTargetGrade,
  selectableTargetBands,
  type TargetPlannerResult,
} from "@/lib/domain/co-grade-target-planner";
import type { GradingTemplateDoc } from "@/lib/domain/grading-template";
import { cn } from "@/lib/utils";

export type TargetGradePanelProps = {
  template: GradingTemplateDoc;
  yourScores: Record<string, string>;
  maxScores: Record<string, string>;
  snapshot: CalculatorSnapshot;
  onApplySuggestions: (fills: Record<string, string>) => void;
};

/** Inverse planner UI for blank activities. */
export function TargetGradePanel({
  template,
  yourScores,
  maxScores,
  snapshot,
  onApplySuggestions,
}: TargetGradePanelProps) {
  const bands = React.useMemo(() => selectableTargetBands(), []);
  const [gradeValue, setGradeValue] = React.useState("3");
  /** Once true, recompute whenever scores / target change. */
  const [active, setActive] = React.useState(false);

  const plan: TargetPlannerResult | null = React.useMemo(() => {
    if (!active) return null;
    const grade = Number(gradeValue);
    if (!Number.isFinite(grade)) return null;
    return planTargetGrade(
      template,
      { yourScores, maxScores },
      { kind: "numerical", grade },
    );
  }, [active, gradeValue, template, yourScores, maxScores]);

  const selectedBand = bands.find((b) => String(b.grade) === gradeValue);

  return (
    <Card
      hasHeader
      title="Target grade planner"
      className="w-full min-w-0"
      data-slot="gs-target-grade-panel"
      hasHeaderBadge
      headerBadge={
        <span className="text-caption text-text-muted">Local scores</span>
      }
    >
      <div className="flex w-full min-w-0 flex-col gap-space-4">
        <p className="text-body-sm text-text-secondary">
          Choose a numerical grade. GoldenSync suggests scores for{" "}
          <span className="font-medium text-text-primary">open</span> activities
          (blank cells) so your projected average reaches that band. Entered
          scores stay fixed.
        </p>

        <div className="flex flex-col gap-space-3 sm:flex-row sm:items-end sm:justify-between">
          <label className="flex min-w-0 flex-col gap-space-1">
            <span className="text-caption uppercase tracking-wide text-text-muted">
              Target grade
            </span>
            <select
              className={cn(
                "h-11 min-h-11 w-full min-w-[12rem] rounded-md border border-border-strong",
                "bg-bg-elevated px-space-3 text-body-sm text-text-primary",
                "outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
              )}
              value={gradeValue}
              onChange={(e) => setGradeValue(e.target.value)}
            >
              {bands.map((b) => (
                <option key={b.grade} value={String(b.grade)}>
                  {b.grade.toFixed(b.grade % 1 === 0 ? 1 : 2)} ({b.letter}) ·{" "}
                  {b.percentLabel}%
                </option>
              ))}
            </select>
          </label>

          <Button
            variant="Secondary"
            size="md"
            onClick={() => setActive(true)}
            className="gap-space-2"
          >
            <Target className="size-3.5" aria-hidden />
            Calculate needed scores
          </Button>
        </div>

        {selectedBand ? (
          <p className="text-caption text-text-muted">
            Need at least {selectedBand.minAverage}% average · current{" "}
            {snapshot.anyScoreEntered
              ? `${formatPct(snapshot.finalAverage)}%`
              : "— (no scores yet)"}
          </p>
        ) : null}

        {plan ? (
          <div className="flex w-full min-w-0 flex-col gap-space-3">
            {plan.blockers.length > 0 ? (
              <Banner
                variant={plan.feasible ? "Warning" : "Error"}
                message={plan.blockers.join(" ")}
                hasAction={false}
                className="w-full"
              />
            ) : null}

            {plan.feasible && plan.suggestions.length === 0 ? (
              <p className="text-body-sm text-status-success">
                Current scores already meet this target
                {plan.openTasks.length > 0
                  ? " (open activities still count as 0 until filled)."
                  : "."}
              </p>
            ) : null}

            {plan.suggestions.length > 0 ? (
              <>
                <div className="w-full min-w-0 overflow-x-auto">
                  <table className="w-full min-w-[360px] table-fixed border-collapse text-left">
                    <thead>
                      <tr className="border-b border-border-subtle bg-bg-subtle">
                        {(["CO", "Activity", "Need / Max"] as const).map(
                          (h) => (
                            <th
                              key={h}
                              className="px-space-2 py-space-2 text-overline text-text-muted"
                            >
                              {h}
                            </th>
                          ),
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {plan.suggestions.map((s) => (
                        <tr
                          key={s.taskId}
                          className="border-b border-border-subtle"
                        >
                          <td className="px-space-2 py-space-2 text-ui font-medium text-text-primary">
                            {s.coCode}
                          </td>
                          <td className="px-space-2 py-space-2 text-ui text-text-secondary">
                            {s.taskLabel}
                          </td>
                          <td className="px-space-2 py-space-2 text-ui tabular-nums text-text-primary">
                            {s.suggestedYourScoreRaw} / {s.maxScore}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {plan.projectedSnapshot ? (
                  <p className="text-caption text-text-muted">
                    Projected average{" "}
                    {formatPct(plan.projectedSnapshot.finalAverage)}%
                    {plan.projectedSnapshot.grade
                      ? ` · ${plan.projectedSnapshot.grade.numerical} (${plan.projectedSnapshot.grade.letter})`
                      : ""}
                    {plan.feasible
                      ? ""
                      : " — review blockers before applying"}
                  </p>
                ) : null}

                <div className="flex justify-end">
                  <Button
                    variant="Primary"
                    size="sm"
                    disabled={plan.suggestions.length === 0}
                    onClick={() => {
                      const fills: Record<string, string> = {};
                      for (const s of plan.suggestions) {
                        fills[s.taskId] = s.suggestedYourScoreRaw;
                      }
                      onApplySuggestions(fills);
                    }}
                  >
                    Apply to open activities
                  </Button>
                </div>
              </>
            ) : null}
          </div>
        ) : null}
      </div>
    </Card>
  );
}
