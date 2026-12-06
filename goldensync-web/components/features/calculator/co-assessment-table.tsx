"use client";

// WHAT: Editable Table 3 — CO groups, tasks, weights, and domain note.
// SCREEN: Grading System tab inside subject (GradingTemplatePanel).
// HOW: Parent owns `groups` + `domainNote`; this file calls onChange callbacks.
// EDIT: Weight validation uses coWeightTotal — keep CO % summing to ~100.
// RISK: Low locally; bad weights break calculator math downstream.

/**
 * Table 3 — Course Outcome Assessment Tasks (grouped by CO, rowspan).
 */

import { Plus, RotateCcw, Trash2 } from "lucide-react";
import * as React from "react";

import { Button, Card } from "@/components/core";
import {
  CALCULATOR_TABLE_HEAD,
  GRADING_CARD_TITLE,
  GRADING_SECTION_LABEL,
} from "@/components/features/calculator/calculator-chrome";
import { DeleteConfirmDialog } from "@/components/ui/alert-dialog";
import {
  coWeightTotal,
  createEmptyCoGroup,
  createEmptyTask,
  DEFAULT_GRADING_TEMPLATE,
  type CoAssessmentGroup,
} from "@/lib/domain/grading-template";
import { FIELD_PLACEHOLDERS } from "@/lib/ui/field-placeholders";
import { cn } from "@/lib/utils";

// WHAT: Shared input styling for table cells (hover/focus borders).
const cellInput = cn(
  "box-border w-full min-w-0 max-w-full rounded-sm border border-transparent bg-transparent px-1 py-0.5",
  "text-ui font-medium leading-snug tracking-tight text-text-primary outline-none",
  "transition-[border-color,background-color] placeholder:text-text-muted",
  "hover:border-border-subtle focus:border-border-focus focus:bg-bg-subtle",
);

export type CoAssessmentTableProps = {
  groups: CoAssessmentGroup[];
  domainNote: string;
  onChangeGroups: (groups: CoAssessmentGroup[]) => void;
  onChangeDomainNote: (note: string) => void;
};

/** Editable CO assessment matrix with weight total + domain note. */
export function CoAssessmentTable({
  groups,
  domainNote,
  onChangeGroups,
  onChangeDomainNote,
}: CoAssessmentTableProps) {
  // HOW: Header badge turns green when all CO weight % ≈ 100.
  const total = coWeightTotal(groups);
  const totalOk = Math.abs(total - 100) < 0.05;

  function updateGroup(id: string, patch: Partial<CoAssessmentGroup>) {
    onChangeGroups(
      groups.map((g) => (g.id === id ? { ...g, ...patch } : g)),
    );
  }

  function updateTask(
    groupId: string,
    taskId: string,
    patch: Partial<CoAssessmentGroup["tasks"][number]>,
  ) {
    onChangeGroups(
      groups.map((g) =>
        g.id !== groupId
          ? g
          : {
              ...g,
              tasks: g.tasks.map((t) =>
                t.id === taskId ? { ...t, ...patch } : t,
              ),
            },
      ),
    );
  }

  function addGroup() {
    onChangeGroups([
      ...groups,
      createEmptyCoGroup(groups.length + 1),
    ]);
  }

  // WHAT: Holds either a CO group or a single assessment task waiting for delete confirmation. RISK: Low.
  const [pendingDelete, setPendingDelete] = React.useState<
    | { kind: "group"; groupId: string }
    | { kind: "task"; groupId: string; taskId: string }
    | null
  >(null);

  function removeGroup(id: string) {
    if (groups.length <= 1) return;
    onChangeGroups(groups.filter((g) => g.id !== id));
  }

  function addTask(groupId: string) {
    onChangeGroups(
      groups.map((g) =>
        g.id === groupId
          ? { ...g, tasks: [...g.tasks, createEmptyTask()] }
          : g,
      ),
    );
  }

  function removeTask(groupId: string, taskId: string) {
    onChangeGroups(
      groups.map((g) => {
        if (g.id !== groupId) return g;
        if (g.tasks.length <= 1) return g;
        return { ...g, tasks: g.tasks.filter((t) => t.id !== taskId) };
      }),
    );
  }

  function reset() {
    onChangeGroups(
      DEFAULT_GRADING_TEMPLATE.coGroups.map((g) => ({
        ...g,
        tasks: g.tasks.map((t) => ({ ...t })),
      })),
    );
    onChangeDomainNote(DEFAULT_GRADING_TEMPLATE.domainNote);
  }

  return (
    <Card
      title="Course Outcome (CO) Assessment Tasks"
      hasHeader
      floating={false}
      className={cn(
        "gs-glass-float-force w-full min-w-0",
        GRADING_CARD_TITLE,
      )}
    >
      <div className="flex w-full min-w-0 flex-col gap-space-4">
        <div className="w-full min-w-0 overflow-x-auto">
          <table className="w-full min-w-[720px] table-fixed border-collapse text-left">
            <thead>
              <tr className="border-b border-border-subtle bg-bg-subtle">
                {(
                  [
                    { full: "CO", short: "CO" },
                    { full: "Weight %", short: "Wt %" },
                    { full: "Assessment Task", short: "Task" },
                    { full: "Weight", short: "Wt" },
                    { full: "Final Weight", short: "Final" },
                    { full: "C/P/A", short: "C/P/A" },
                    { full: "", short: "" },
                  ] as const
                ).map((col, i) => (
                  <th
                    key={col.full || `a-${i}`}
                    className={cn(
                      "px-space-2 py-space-2 whitespace-nowrap",
                      CALCULATOR_TABLE_HEAD,
                      (i === 0 || i === 1) &&
                        "w-[72px] px-space-1 text-center",
                      i === 2 && "min-w-0",
                      (i === 3 || i === 4) && "w-[88px]",
                      i === 5 && "w-[64px]",
                      i === 6 && "w-10 px-space-1",
                    )}
                    aria-label={col.full || "Actions"}
                    title={col.full || undefined}
                  >
                    <span className="md:hidden">{col.short}</span>
                    <span className="hidden md:inline">{col.full}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {groups.map((group) =>
                group.tasks.map((task, ti) => (
                  <tr
                    key={task.id}
                    className={cn(
                      "border-b border-border-subtle align-top",
                      ti === 0 && "border-t-2 border-t-border-default",
                    )}
                  >
                    {ti === 0 ? (
                      <>
                        <td
                          rowSpan={group.tasks.length}
                          className="w-[72px] whitespace-nowrap border-r border-border-subtle bg-bg-subtle/60 p-space-1 align-middle"
                        >
                          <div className="mx-auto flex w-fit max-w-full flex-col items-center gap-space-1">
                            <input
                              aria-label="Course outcome code"
                              className={cn(
                                cellInput,
                                "w-14 text-center font-semibold",
                              )}
                              value={group.code}
                              placeholder={FIELD_PLACEHOLDERS.coCode}
                              onChange={(e) =>
                                updateGroup(group.id, { code: e.target.value })
                              }
                            />
                            <Button
                              variant="Ghost"
                              size="sm"
                              onClick={() => addTask(group.id)}
                            >
                              <Plus className="size-3" aria-hidden />
                              Task
                            </Button>
                            <Button
                              variant="Ghost"
                              size="sm"
                              disabled={groups.length <= 1}
                              onClick={() =>
                                setPendingDelete({
                                  kind: "group",
                                  groupId: group.id,
                                })
                              }
                            >
                              <Trash2 className="size-3 text-status-error" aria-hidden />
                              CO
                            </Button>
                          </div>
                        </td>
                        <td
                          rowSpan={group.tasks.length}
                          className="w-[72px] whitespace-nowrap border-r border-border-subtle bg-bg-subtle/60 p-space-1 align-middle"
                        >
                          <input
                            aria-label={`${group.code} weight percent`}
                            className={cn(
                              cellInput,
                              "mx-auto block w-14 text-center",
                            )}
                            value={group.weightPercent}
                            placeholder={FIELD_PLACEHOLDERS.coWeight}
                            onChange={(e) =>
                              updateGroup(group.id, {
                                weightPercent: e.target.value,
                              })
                            }
                          />
                        </td>
                      </>
                    ) : null}
                    <td className="min-w-0 p-space-1">
                      <input
                        aria-label="Assessment task"
                        className={cellInput}
                        value={task.task}
                        placeholder={FIELD_PLACEHOLDERS.taskName}
                        onChange={(e) =>
                          updateTask(group.id, task.id, {
                            task: e.target.value,
                          })
                        }
                      />
                    </td>
                    <td className="w-[88px] min-w-0 p-space-1">
                      <input
                        aria-label="Task weight"
                        className={cellInput}
                        value={task.weight}
                        placeholder={FIELD_PLACEHOLDERS.taskWeight}
                        onChange={(e) =>
                          updateTask(group.id, task.id, {
                            weight: e.target.value,
                          })
                        }
                      />
                    </td>
                    <td className="w-[88px] min-w-0 p-space-1">
                      <input
                        aria-label="Final weight"
                        className={cellInput}
                        value={task.finalWeight}
                        placeholder={FIELD_PLACEHOLDERS.finalWeight}
                        onChange={(e) =>
                          updateTask(group.id, task.id, {
                            finalWeight: e.target.value,
                          })
                        }
                      />
                    </td>
                    <td className="w-[64px] min-w-0 p-space-1">
                      <input
                        aria-label="Domain C/P/A"
                        className={cn(cellInput, "text-center")}
                        value={task.domain}
                        placeholder={FIELD_PLACEHOLDERS.domainCpa}
                        onChange={(e) =>
                          updateTask(group.id, task.id, {
                            domain: e.target.value,
                          })
                        }
                      />
                    </td>
                    <td className="w-10 p-space-1 align-middle">
                      <Button
                        variant="Ghost"
                        size="sm"
                        aria-label="Remove task"
                        disabled={group.tasks.length <= 1}
                        onClick={() =>
                          setPendingDelete({
                            kind: "task",
                            groupId: group.id,
                            taskId: task.id,
                          })
                        }
                      >
                        <Trash2 className="size-3.5 text-status-error" aria-hidden />
                      </Button>
                    </td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
        </div>
        {/* WHAT: Floating glass popup asking the user to confirm before removing a CO group or task. RISK: Medium. */}
        <DeleteConfirmDialog
          open={pendingDelete !== null}
          onOpenChange={(next) => {
            if (!next) setPendingDelete(null);
          }}
          title={
            pendingDelete?.kind === "group"
              ? "Remove course outcome group?"
              : "Remove assessment task?"
          }
          description={
            pendingDelete?.kind === "group"
              ? "This will remove the entire CO group and its assessment tasks."
              : "This assessment task will be removed from its CO group."
          }
          confirmLabel={
            pendingDelete?.kind === "group" ? "Remove CO" : "Remove task"
          }
          onConfirm={() => {
            if (!pendingDelete) return;
            if (pendingDelete.kind === "group") {
              removeGroup(pendingDelete.groupId);
            } else {
              removeTask(pendingDelete.groupId, pendingDelete.taskId);
            }
          }}
        />

        {/* WHAT: Domain Note capsule + weight total under the note field. */}
        <div className="flex w-full min-w-0 flex-col items-center gap-space-2">
          <p className={GRADING_SECTION_LABEL}>Domain Note</p>
          <label className="flex w-full min-w-0 flex-col gap-space-1">
            <span className="sr-only">Domain note</span>
            <input
              className={cn(
                cellInput,
                "rounded-md border border-border-subtle px-space-2 py-space-2 italic",
              )}
              value={domainNote}
              placeholder={FIELD_PLACEHOLDERS.domainNote}
              onChange={(e) => onChangeDomainNote(e.target.value)}
              aria-label="Domain evaluation note"
            />
          </label>
          <p
            className={cn(
              "w-full text-center text-caption font-semibold",
              totalOk ? "text-status-success" : "text-status-error",
            )}
          >
            Weight % total: {total.toFixed(total % 1 === 0 ? 0 : 2)}%
            {totalOk ? "" : " (must be 100%)"}
          </p>
        </div>

        <div className="flex w-full items-center justify-end gap-space-2">
          <Button
            variant="IconOnly"
            size="md"
            aria-label="Reset to default"
            title="Reset to default"
            onClick={reset}
          >
            <RotateCcw className="size-5" aria-hidden />
          </Button>
          <Button
            variant="IconOnly"
            size="md"
            aria-label="Add CO"
            title="Add CO"
            onClick={addGroup}
          >
            <Plus className="size-5" aria-hidden />
          </Button>
        </div>
      </div>
    </Card>
  );
}
