"use client";

// WHAT: Pick a target numerical grade → see needed scores on open activities.
// SCREEN: Grade Calculator, above CO score cards.
// HOW: planTargetGrade; Save fills blank your-score cells; Delete clears plan UI; Hide collapses results.
// KEEP: Does not overwrite entered scores; local suggestions only.
// RISK: Low.

/**
 * Target grade planner panel — inverse fill for open calculator tasks.
 */

import { Eye, EyeOff, Save, Target, Trash2 } from "lucide-react";
import * as React from "react";

import { Banner, Button, Card } from "@/components/core";
import { DeleteConfirmDialog } from "@/components/ui/alert-dialog";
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
  /** WHAT: Hide collapses the goal-score results without clearing the plan. */
  const [resultsHidden, setResultsHidden] = React.useState(false);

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

  function handleCalculate() {
    setActive(true);
    setResultsHidden(false);
  }

  // WHAT: Controls the floating glass AlertDialog before clearing calculated target scores. RISK: Low.
  const [clearConfirmOpen, setClearConfirmOpen] = React.useState(false);

  function handleClearPlan() {
    setActive(false);
    setResultsHidden(false);
  }

  function handleSaveSuggestions() {
    if (!plan || plan.suggestions.length === 0) return;
    const fills: Record<string, string> = {};
    for (const s of plan.suggestions) {
      fills[s.taskId] = s.suggestedYourScoreRaw;
    }
    onApplySuggestions(fills);
  }

  const showResults = Boolean(plan) && !resultsHidden;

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
                "h-11 min-h-11 w-full min-w-[12rem] rounded-[14px] border border-[var(--glass-input-border)]",
                "bg-[var(--glass-input-bg)] px-space-3 text-body-sm text-white",
                "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus",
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

          {/* WHAT: Calculate runs the planner; Hide/Show collapses the goal table. EDIT: Icons only. */}
          <div className="flex flex-wrap items-center gap-space-2">
            <Button
              variant="Secondary"
              size="md"
              onClick={handleCalculate}
              className="gap-space-2"
            >
              <Target className="size-5" aria-hidden />
              Calculate needed scores
            </Button>
            <Button
              variant="IconOnly"
              size="md"
              disabled={!plan}
              aria-label={
                resultsHidden ? "Show goal scores" : "Hide goal scores"
              }
              title={resultsHidden ? "Show goal scores" : "Hide goal scores"}
              onClick={() => setResultsHidden((h) => !h)}
            >
              {resultsHidden ? (
                <Eye className="size-6" aria-hidden />
              ) : (
                <EyeOff className="size-6" aria-hidden />
              )}
            </Button>
          </div>
        </div>

        {selectedBand ? (
          <p className="text-caption text-text-muted">
            Need at least {selectedBand.minAverage}% average · current{" "}
            {snapshot.anyScoreEntered
              ? `${formatPct(snapshot.finalAverage)}%`
              : "— (no scores yet)"}
          </p>
        ) : null}

        {showResults && plan ? (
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
                      : " — review blockers before saving"}
                  </p>
                ) : null}
              </>
            ) : null}

            {/* WHAT: Save fills blank cells; Delete clears this calculation only. */}
            <div className="flex justify-end gap-space-2">
              <Button
                variant="IconOnly"
                size="md"
                disabled={plan.suggestions.length === 0}
                aria-label="Save needed scores to open activities"
                title="Save needed scores to open activities"
                onClick={handleSaveSuggestions}
              >
                <Save className="size-6" aria-hidden />
              </Button>
              <Button
                variant="IconOnly"
                size="md"
                aria-label="Clear calculated needed scores"
                title="Clear calculated needed scores"
                onClick={() => setClearConfirmOpen(true)}
              >
                <Trash2 className="size-6 text-status-error" aria-hidden />
              </Button>
            </div>
          </div>
        ) : null}
      </div>
      {/* WHAT: Floating glass popup asking the user to confirm before clearing calculated needed scores. RISK: Low. */}
      <DeleteConfirmDialog
        open={clearConfirmOpen}
        onOpenChange={setClearConfirmOpen}
        title="Clear calculated scores?"
        description="This will remove the calculated needed scores from your target grade plan."
        confirmLabel="Clear scores"
        onConfirm={handleClearPlan}
      />
    </Card>
  );
}
