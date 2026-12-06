"use client";

// WHAT: Pick a target numerical grade → view needed scores (read-only popup).
// SCREEN: Grade Calculator, above CO score cards.
// HOW: planTargetGrade; Calculate opens floating glass table; no apply to calculator.
// KEEP: Does not overwrite entered scores; view-only suggestions.
// RISK: Low.

/**
 * Target grade planner panel — inverse preview for open calculator tasks.
 */

import { Eye, X } from "lucide-react";
import * as React from "react";

import { Banner, Button, Card } from "@/components/core";
import {
  CALCULATOR_CARD_TITLE,
  CALCULATOR_TABLE_HEAD,
} from "@/components/features/calculator/calculator-chrome";
import { TargetBullseyeIcon } from "@/components/features/calculator/target-bullseye-icon";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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

/** Shared outer capsule for grade + CO. */
const SELECT_CAPSULE =
  "flex h-11 min-h-11 min-w-0 flex-1 items-stretch overflow-hidden rounded-full border border-white/15 bg-white/[0.06] shadow-[0_6px_18px_rgba(0,0,0,0.22)] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-border-focus";

/** Borderless triggers inside the shared capsule. */
const SELECT_TRIGGER_INNER =
  "h-full min-h-0 w-full rounded-none border-0 bg-transparent px-3 text-ui font-medium text-text-primary shadow-none outline-none focus-visible:border-0 focus-visible:ring-0 focus-visible:ring-offset-0 data-[size=default]:h-full";

function formatGradeShort(grade: number, letter: string): string {
  const g = grade.toFixed(grade % 1 === 0 ? 1 : 2);
  return `${g}(${letter})`;
}

function formatGradeChoice(grade: number, letter: string, percentLabel: string): string {
  const g = grade.toFixed(grade % 1 === 0 ? 1 : 2);
  return `${g} (${letter}) · ${percentLabel}%`;
}

export type TargetGradePanelProps = {
  template: GradingTemplateDoc;
  yourScores: Record<string, string>;
  maxScores: Record<string, string>;
  snapshot: CalculatorSnapshot;
};

/** Inverse planner UI for blank activities — view-only popup. */
export function TargetGradePanel({
  template,
  yourScores,
  maxScores,
  snapshot,
}: TargetGradePanelProps) {
  const bands = React.useMemo(() => selectableTargetBands(), []);
  const coOptions = React.useMemo(
    () =>
      template.coGroups.map((g) => ({
        groupId: g.id,
        code: g.code,
      })),
    [template],
  );
  const [gradeValue, setGradeValue] = React.useState("3");
  const [coGroupId, setCoGroupId] = React.useState(
    () => coOptions[0]?.groupId ?? "",
  );
  /** Once true, recompute whenever scores / target / CO change. */
  const [active, setActive] = React.useState(false);
  /** WHAT: Floating view-only results dialog. */
  const [resultsOpen, setResultsOpen] = React.useState(false);

  /* Keep CO selection valid when template groups change. */
  React.useEffect(() => {
    if (coOptions.length === 0) {
      setCoGroupId("");
      return;
    }
    if (!coOptions.some((c) => c.groupId === coGroupId)) {
      setCoGroupId(coOptions[0]!.groupId);
    }
  }, [coOptions, coGroupId]);

  const selectedCo = coOptions.find((c) => c.groupId === coGroupId);
  const selectedCoSnapshot = snapshot.cos.find((c) => c.groupId === coGroupId);

  const plan: TargetPlannerResult | null = React.useMemo(() => {
    if (!active || !coGroupId) return null;
    const grade = Number(gradeValue);
    if (!Number.isFinite(grade)) return null;
    return planTargetGrade(
      template,
      { yourScores, maxScores },
      { kind: "numerical", grade },
      { groupId: coGroupId },
    );
  }, [active, gradeValue, coGroupId, template, yourScores, maxScores]);

  const selectedBand = bands.find((b) => String(b.grade) === gradeValue);

  function handleCalculate() {
    setActive(true);
    setResultsOpen(true);
  }

  function handleViewResults() {
    if (!plan) return;
    setResultsOpen(true);
  }

  return (
    <Card
      hasHeader
      title="Target grade planner"
      floating={false}
      className={cn(
        "gs-glass-float-force w-full min-w-0",
        CALCULATOR_CARD_TITLE,
      )}
      data-slot="gs-target-grade-panel"
      hasHeaderBadge
      headerBadge={
        <span className="text-caption text-text-muted">Local scores</span>
      }
    >
      <div className="flex w-full min-w-0 flex-col gap-space-4">
        <p className="text-body-sm text-text-secondary">
          Choose a numerical grade and CO. GoldenSync previews scores for{" "}
          <span className="font-medium text-text-primary">open</span> activities
          in that CO only. Preview is view-only — it does not change your
          calculator scores.
        </p>

        {/* WHAT: Grade + CO glass selects (year-level wheel) + Calculate/View. */}
        <div className="flex w-full min-w-0 flex-col gap-space-1">
          <span className="text-caption uppercase tracking-wide text-text-muted">
            Target grade
          </span>
          <div className="flex w-full min-w-0 items-center gap-space-2">
            {/* WHAT: Grade + CO share one glass capsule (divider between). */}
            <div className={SELECT_CAPSULE}>
              <div className="min-w-0 flex-1">
                <Select
                  value={gradeValue}
                  onValueChange={(v) => {
                    if (v != null) setGradeValue(v);
                  }}
                >
                  <SelectTrigger
                    id="gs-target-grade"
                    aria-label="Target grade"
                    className={SELECT_TRIGGER_INNER}
                  >
                    <SelectValue>
                      {selectedBand
                        ? formatGradeShort(
                            selectedBand.grade,
                            selectedBand.letter,
                          )
                        : "Grade"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {bands.map((b) => (
                      <SelectItem key={b.grade} value={String(b.grade)}>
                        {formatGradeChoice(b.grade, b.letter, b.percentLabel)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div
                className="my-2 w-px shrink-0 self-stretch bg-white/20"
                aria-hidden
              />

              <div className="w-[5.25rem] shrink-0 sm:w-[6rem]">
                <Select
                  value={coGroupId || undefined}
                  onValueChange={(v) => {
                    if (v != null) setCoGroupId(v);
                  }}
                  disabled={coOptions.length === 0}
                >
                  <SelectTrigger
                    id="gs-target-co"
                    aria-label="Course outcome"
                    className={SELECT_TRIGGER_INNER}
                  >
                    <SelectValue>{selectedCo?.code ?? "CO"}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {coOptions.map((co) => (
                      <SelectItem key={co.groupId} value={co.groupId}>
                        {co.code}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button
              variant="Secondary"
              size="md"
              onClick={handleCalculate}
              disabled={!coGroupId}
              aria-label="Calculate needed scores"
              title="Calculate needed scores"
              className="size-11 min-h-11 shrink-0 gap-space-2 p-0 md:h-11 md:w-auto md:px-4"
            >
              <TargetBullseyeIcon className="size-5" />
              <span className="hidden md:inline">Calculate needed scores</span>
            </Button>
            <Button
              variant="IconOnly"
              size="md"
              disabled={!plan}
              aria-label="View needed scores"
              title="View needed scores"
              onClick={handleViewResults}
            >
              <Eye className="size-6" aria-hidden />
            </Button>
          </div>
        </div>

        {selectedBand && selectedCo ? (
          <p className="text-caption text-text-muted">
            Need at least {selectedBand.minAverage}% on {selectedCo.code} ·
            current{" "}
            {selectedCoSnapshot
              ? `${formatPct(selectedCoSnapshot.average)}%`
              : "—"}
          </p>
        ) : null}
      </div>

      {/* WHAT: View-only floating glass results — no save/apply into calculator. RISK: Low */}
      <Dialog open={resultsOpen} onOpenChange={setResultsOpen}>
        <DialogContent
          showCloseButton={false}
          className={cn(
            "gs-glass gs-glass-overlay fixed top-1/2 left-1/2 z-[130] flex max-h-[min(90dvh,640px)] w-[min(520px,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col gap-0 overflow-hidden p-0 text-left text-white",
            "rounded-[24px] border border-[var(--glass-border)] shadow-[0_24px_64px_rgba(0,0,0,0.52)] ring-0",
            "bg-[color-mix(in_srgb,var(--bg-overlay)_78%,transparent)] ![backdrop-filter:blur(18px)_saturate(140%)] ![-webkit-backdrop-filter:blur(18px)_saturate(140%)]",
          )}
        >
          <DialogHeader className="relative flex shrink-0 flex-col items-center border-b border-border-subtle px-12 py-3 text-center sm:px-14">
            <DialogTitle className="w-full text-center text-heading-sm font-bold text-[#ef4444] [text-shadow:none] [filter:none]">
              Needed scores
            </DialogTitle>
            <DialogDescription className="mt-0.5 w-full text-center text-caption text-text-muted">
              {[
                "View Only",
                selectedCo?.code,
                selectedBand
                  ? `Target ${formatGradeShort(selectedBand.grade, selectedBand.letter)}`
                  : null,
              ]
                .filter(Boolean)
                .join(" -> ")}
            </DialogDescription>
            <Button
              variant="IconOnly"
              size="md"
              aria-label="Close"
              title="Close"
              className="absolute top-2 right-2 size-9 min-h-9 rounded-[12px]"
              onClick={() => setResultsOpen(false)}
            >
              <X className="size-5" aria-hidden />
            </Button>
          </DialogHeader>

          <div className="flex min-h-0 flex-1 flex-col gap-space-3 overflow-y-auto p-4 sm:p-5">
            {!plan ? (
              <p className="text-body-sm text-text-muted">No plan yet.</p>
            ) : (
              <>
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
                  <div className="w-full min-w-0 overflow-x-auto">
                    <table className="w-full min-w-[320px] table-fixed border-collapse text-left">
                      <thead>
                        <tr className="border-b border-border-subtle bg-white/10">
                          {(["CO", "Activity", "Need / Max"] as const).map(
                            (h) => (
                              <th
                                key={h}
                                className={cn(
                                  "px-space-2 py-space-2",
                                  CALCULATOR_TABLE_HEAD,
                                )}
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
                            <td className="px-space-2 py-space-2 text-ui font-semibold tabular-nums text-white">
                              {s.suggestedYourScoreRaw} / {s.maxScore}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}

                {plan.projectedSnapshot ? (
                  <p className="w-full text-center text-caption font-semibold text-white">
                    Projected {selectedCo?.code ?? "CO"} average{" "}
                    {formatPct(
                      plan.projectedSnapshot.cos.find(
                        (c) => c.groupId === coGroupId,
                      )?.average ?? plan.projectedSnapshot.finalAverage,
                    )}
                    %
                  </p>
                ) : null}
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
