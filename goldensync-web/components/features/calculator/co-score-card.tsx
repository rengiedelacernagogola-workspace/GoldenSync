"use client";

// WHAT: One CO block — enter scores behind Edit; sequential unlock after Save.
// SCREEN: Grade Calculator tab; one card per course outcome group.
// HOW: Edit unlocks fields; task N locked until task N-1 is saved with a score.
// EDIT: Pass rule (60% CO average) shown in tooltip — logic in co-grade-calculator.
// RISK: Scores over max show inline error but still accept typing.

/**
 * One CO card — task scores, live weighted scores, CO summary + progress.
 */

import { CircleHelp, Pencil, Save } from "lucide-react";
import * as React from "react";

import { Button, Card } from "@/components/core";
import {
  CALCULATOR_CARD_TITLE,
  CALCULATOR_CO_ACTION_BTN,
  CALCULATOR_CO_HEADER_ACTIONS,
  CALCULATOR_TABLE_HEAD,
} from "@/components/features/calculator/calculator-chrome";
import {
  formatPct,
  type CoScoreResult,
} from "@/lib/domain/co-grade-calculator";
import { FIELD_PLACEHOLDERS } from "@/lib/ui/field-placeholders";
import { cn } from "@/lib/utils";

const cellInput = cn(
  "box-border w-full min-w-0 max-w-full rounded-sm border border-transparent bg-transparent px-1 py-0.5",
  "text-ui font-medium leading-snug tracking-tight text-text-primary outline-none",
  "transition-[border-color,background-color] placeholder:text-text-muted",
  "hover:border-border-subtle focus:border-border-focus focus:bg-bg-subtle",
  "disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-transparent disabled:focus:bg-transparent",
);

/** True when a saved your-score counts as settled (unlocks the next activity). */
export function isSettledYourScore(raw: string | undefined): boolean {
  const t = (raw ?? "").trim();
  if (t === "") return false;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0;
}

export type CoScoreCardProps = {
  result: CoScoreResult;
  yourScores: Record<string, string>;
  maxScores: Record<string, string>;
  /** Last saved your-scores — drives sequential unlock within this CO. */
  savedYourScores: Record<string, string>;
  onYourScoreChange: (taskId: string, value: string) => void;
  onMaxScoreChange: (taskId: string, value: string) => void;
  /** Persist this CO’s scores and settle filled activities. */
  onSaveCo?: () => void | Promise<void>;
  /** Restore this CO’s fields from last saved when leaving edit without save. */
  onCancelEditCo?: () => void;
  actionsDisabled?: boolean;
  /** True while another CO card is saving — blocks Save only. */
  saveDisabled?: boolean;
};

/** Editable CO assessment score card. */
export function CoScoreCard({
  result,
  yourScores,
  maxScores,
  savedYourScores,
  onYourScoreChange,
  onMaxScoreChange,
  onSaveCo,
  onCancelEditCo,
  actionsDisabled = false,
  saveDisabled = false,
}: CoScoreCardProps) {
  const passed = result.status === "PASSED";
  const avgPct = Math.min(100, Math.max(0, result.average));
  const [tipOpen, setTipOpen] = React.useState(false);
  const [editing, setEditing] = React.useState(false);

  const editLabel = editing
    ? `Cancel editing ${result.code}`
    : `Edit ${result.code} scores`;
  const saveLabel = `Save ${result.code} scores`;

  function toggleEdit() {
    if (actionsDisabled) return;
    if (editing) {
      onCancelEditCo?.();
      setEditing(false);
      return;
    }
    setEditing(true);
  }

  async function handleSave() {
    if (!onSaveCo || actionsDisabled || saveDisabled) return;
    try {
      await onSaveCo();
      setEditing(false);
    } catch {
      /* Stay in edit when save is rejected so the user can retry. */
    }
  }

  return (
    <Card
      title={`${result.code} — ${formatPct(result.coWeightPercent, result.coWeightPercent % 1 === 0 ? 0 : 2)}% of Final Grade`}
      hasHeader
      floating={false}
      hasHeaderBadge
      headerBadge={
        <div className="flex shrink-0 items-center gap-1">
          <Button
            type="button"
            variant="IconOnly"
            size="md"
            disabled={actionsDisabled}
            aria-label={editLabel}
            title={editLabel}
            aria-pressed={editing}
            className={CALCULATOR_CO_ACTION_BTN}
            onClick={toggleEdit}
          >
            <Pencil aria-hidden />
          </Button>
          {onSaveCo ? (
            <Button
              type="button"
              variant="IconOnly"
              size="md"
              disabled={actionsDisabled || saveDisabled || !editing}
              aria-label={saveLabel}
              title={
                editing
                  ? saveLabel
                  : `Turn on Edit before saving ${result.code}`
              }
              className={CALCULATOR_CO_ACTION_BTN}
              onClick={() => void handleSave()}
            >
              <Save aria-hidden />
            </Button>
          ) : null}
        </div>
      }
      className={cn(
        "gs-glass-float-force w-full min-w-0",
        CALCULATOR_CARD_TITLE,
        CALCULATOR_CO_HEADER_ACTIONS,
      )}
    >
      <div className="flex w-full min-w-0 flex-col gap-space-4">
        {!editing ? (
          <p className="text-caption text-text-muted">
            Tap the pencil to edit scores. Activities unlock in order after you
            save the previous one.
          </p>
        ) : (
          <p className="text-caption text-text-muted">
            Editing {result.code}. Save to settle an activity and unlock the
            next.
          </p>
        )}

        <div className="w-full min-w-0 overflow-x-auto">
          <table className="w-full min-w-[560px] table-fixed border-collapse text-left">
            <thead>
              <tr className="border-b border-border-subtle bg-white/10">
                <th
                  className={cn(
                    "min-w-0 px-space-2 py-space-2",
                    CALCULATOR_TABLE_HEAD,
                  )}
                >
                  Assessment Task
                </th>
                <th
                  className={cn(
                    "w-[88px] px-space-2 py-space-2",
                    CALCULATOR_TABLE_HEAD,
                  )}
                >
                  Max Score
                </th>
                <th
                  className={cn(
                    "w-[88px] px-space-2 py-space-2",
                    CALCULATOR_TABLE_HEAD,
                  )}
                >
                  Your Score
                </th>
                <th
                  className={cn(
                    "w-[88px] px-space-2 py-space-2",
                    CALCULATOR_TABLE_HEAD,
                  )}
                >
                  Weight
                </th>
                <th
                  className={cn(
                    "w-[100px] px-space-2 py-space-2",
                    CALCULATOR_TABLE_HEAD,
                  )}
                >
                  Weighted Score
                </th>
              </tr>
            </thead>
            <tbody>
              {result.tasks.map((task, index) => {
                // HOW: Domain flags when your score > max; aria-invalid for a11y.
                const overMax = task.overMax;
                const prevSettled =
                  index === 0 ||
                  isSettledYourScore(
                    savedYourScores[result.tasks[index - 1]?.taskId],
                  );
                const unlocked = prevSettled;
                const canEdit = editing && unlocked && !actionsDisabled;
                const lockReason = !editing
                  ? "Click Edit to change scores"
                  : !unlocked
                    ? "Save and settle the previous activity first"
                    : undefined;

                return (
                  <tr
                    key={task.taskId}
                    className={cn(
                      "border-b border-border-subtle align-middle last:border-b-0",
                      !unlocked && editing && "opacity-70",
                    )}
                  >
                    <td className="min-w-0 px-space-2 py-space-2 text-ui font-medium text-text-primary">
                      <span className="flex flex-col gap-0.5">
                        <span>{task.task || "—"}</span>
                        {editing && !unlocked ? (
                          <span className="text-caption text-text-muted">
                            Locked — finish & save previous activity
                          </span>
                        ) : null}
                      </span>
                    </td>
                    <td className="min-w-0 p-space-1">
                      <input
                        type="number"
                        min={0}
                        step="any"
                        aria-label={`${task.task} max score`}
                        title={lockReason}
                        disabled={!canEdit}
                        className={cellInput}
                        value={maxScores[task.taskId] ?? "100"}
                        onChange={(e) =>
                          onMaxScoreChange(task.taskId, e.target.value)
                        }
                      />
                    </td>
                    <td className="min-w-0 p-space-1">
                      <input
                        type="number"
                        min={0}
                        max={task.maxScore}
                        step="any"
                        aria-label={`${task.task} your score`}
                        title={lockReason}
                        disabled={!canEdit}
                        aria-invalid={overMax || undefined}
                        className={cn(
                          cellInput,
                          overMax &&
                            "border-status-error focus:border-status-error",
                        )}
                        value={yourScores[task.taskId] ?? ""}
                        placeholder={FIELD_PLACEHOLDERS.scoreZero}
                        onChange={(e) =>
                          onYourScoreChange(task.taskId, e.target.value)
                        }
                      />
                      {overMax ? (
                        <p className="mt-0.5 text-ui-sm text-status-error">
                          Max {task.maxScore}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-space-2 py-space-2 text-ui text-text-secondary">
                      {formatPct(task.weightPercent, 2)}%
                    </td>
                    <td className="px-space-2 py-space-2 text-ui font-medium tabular-nums text-text-primary">
                      {formatPct(task.weightedScore)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex w-full min-w-0 flex-col gap-space-3 rounded-md border border-white/15 bg-white/8 p-space-3">
          <div className="flex flex-wrap items-center gap-x-space-4 gap-y-space-2 text-ui">
            <p className="text-text-secondary">
              CO Average:{" "}
              <span className="font-semibold tabular-nums text-text-primary">
                {formatPct(result.average)}%
              </span>
            </p>
            <p className="relative flex items-center gap-1 text-text-secondary">
              CO Status:{" "}
              <span
                className={cn(
                  "font-semibold",
                  passed ? "text-brand-gold" : "text-status-error",
                )}
              >
                {result.status}
              </span>
              <button
                type="button"
                className="inline-flex text-text-muted hover:text-text-secondary"
                aria-label="About CO status"
                onClick={() => setTipOpen((v) => !v)}
              >
                <CircleHelp className="size-3.5" aria-hidden />
              </button>
              {tipOpen ? (
                <span
                  role="tooltip"
                  className="absolute top-full left-0 z-10 mt-1 max-w-[240px] rounded-md border border-border-strong bg-bg-overlay px-space-2 py-space-1 text-caption text-text-primary"
                >
                  A CO is passed if your weighted average within that CO is 60%
                  or above.
                </span>
              ) : null}
            </p>
            <p className="text-text-secondary">
              Contribution to Final Grade:{" "}
              <span className="font-semibold tabular-nums text-text-primary">
                {formatPct(result.contribution)}%
              </span>{" "}
              out of {formatPct(result.coWeightPercent, 0)}%
            </p>
          </div>

          <div
            className="relative h-2 w-full overflow-hidden rounded-full bg-bg-muted"
            role="progressbar"
            aria-valuenow={Math.round(avgPct)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${result.code} average`}
          >
            <div
              className={cn(
                "absolute inset-y-0 left-0 rounded-full transition-[width]",
                passed ? "bg-brand-gold" : "bg-status-error",
              )}
              style={{ width: `${avgPct}%` }}
            />
            <div
              className="pointer-events-none absolute inset-y-0 w-0 border-l border-dashed border-status-error"
              style={{ left: "60%" }}
              aria-hidden
            />
          </div>
        </div>
      </div>
    </Card>
  );
}
