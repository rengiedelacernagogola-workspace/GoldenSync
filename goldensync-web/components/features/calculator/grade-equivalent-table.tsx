"use client";

// WHAT: Editable Table 2 — numeric grade, %, letter, description rows.
// SCREEN: Grading System tab (first stack: status, equivalent, CO table).
// HOW: Controlled `rows` + onChange; reset pulls DEFAULT_GRADING_TEMPLATE.
// EDIT: Add columns here and in grading-template domain types together.
// KEEP: At least one row — remove button disabled when length <= 1.

/**
 * Table 2 — Numerical Grade Equivalent and Descriptive Interpretation.
 */

import { Plus, RotateCcw, Trash2 } from "lucide-react";
import * as React from "react";

import { Button, Card } from "@/components/core";
import {
  CALCULATOR_TABLE_HEAD,
  GRADING_CARD_TITLE,
} from "@/components/features/calculator/calculator-chrome";
import { DeleteConfirmDialog } from "@/components/ui/alert-dialog";
import {
  createEmptyEquivalentRow,
  DEFAULT_GRADING_TEMPLATE,
  type GradeEquivalentRow,
} from "@/lib/domain/grading-template";
import { FIELD_PLACEHOLDERS } from "@/lib/ui/field-placeholders";
import { cn } from "@/lib/utils";

const cellInput = cn(
  "box-border w-full min-w-0 max-w-full rounded-sm border border-transparent bg-transparent px-1 py-0.5",
  "text-ui font-medium leading-snug tracking-tight text-text-primary outline-none",
  "transition-[border-color,background-color] placeholder:text-text-muted",
  "hover:border-border-subtle focus:border-border-focus focus:bg-bg-subtle",
);

const cellTextarea = cn(
  cellInput,
  "min-h-[2.25rem] resize-y break-words px-1.5 py-1",
);

export type GradeEquivalentTableProps = {
  rows: GradeEquivalentRow[];
  onChange: (rows: GradeEquivalentRow[]) => void;
};

/** Editable 4-column grade equivalent table. */
export function GradeEquivalentTable({
  rows,
  onChange,
}: GradeEquivalentTableProps) {
  function updateRow(id: string, patch: Partial<GradeEquivalentRow>) {
    onChange(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  function addRow() {
    onChange([...rows, createEmptyEquivalentRow()]);
  }

  // WHAT: Holds the grade equivalent row ID waiting for delete confirmation. RISK: Low.
  const [pendingDeleteId, setPendingDeleteId] = React.useState<string | null>(
    null,
  );

  function removeRow(id: string) {
    if (rows.length <= 1) return;
    onChange(rows.filter((r) => r.id !== id));
  }

  function reset() {
    onChange(
      DEFAULT_GRADING_TEMPLATE.equivalentRows.map((r) => ({ ...r })),
    );
  }

  return (
    <Card
      title="Numerical Grade Equivalent and Descriptive Interpretation"
      hasHeader
      floating={false}
      className={cn(
        "gs-glass-float-force w-full min-w-0",
        GRADING_CARD_TITLE,
      )}
    >
      <div className="flex w-full min-w-0 flex-col gap-space-3">
      <div className="w-full min-w-0 overflow-x-auto">
        <table className="w-full min-w-[960px] table-fixed border-collapse text-left">
          <thead>
            <tr className="border-b border-border-subtle bg-bg-subtle">
              {(
                [
                  {
                    full: "Numerical Value",
                    short: "Value",
                    className: "w-[120px]",
                  },
                  {
                    full: "% Equivalent",
                    short: "% Eq.",
                    className: "w-[110px]",
                  },
                  {
                    full: "Letter Equivalent",
                    short: "Letter",
                    className: "w-[140px]",
                  },
                  {
                    full: "Description (The learner…)",
                    short: "Desc.",
                    className: "min-w-0",
                  },
                  {
                    full: "",
                    short: "",
                    className: "w-10 px-space-1",
                  },
                ] as const
              ).map((col, i) => (
                <th
                  key={col.full || `a-${i}`}
                  className={cn(
                    "overflow-hidden px-space-2 py-space-2 whitespace-nowrap",
                    CALCULATOR_TABLE_HEAD,
                    col.className,
                  )}
                  aria-label={col.full || "Actions"}
                  title={col.full || undefined}
                >
                  {col.full ? (
                    <>
                      <span className="md:hidden">{col.short}</span>
                      <span className="hidden md:inline">{col.full}</span>
                    </>
                  ) : null}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.id}
                className="border-b border-border-subtle align-top last:border-b-0"
              >
                <td className="w-[120px] p-space-1">
                  <input
                    aria-label="Numerical value"
                    className={cellInput}
                    value={row.numerical}
                    placeholder={FIELD_PLACEHOLDERS.numericalGrade}
                    onChange={(e) =>
                      updateRow(row.id, { numerical: e.target.value })
                    }
                  />
                </td>
                <td className="w-[110px] p-space-1">
                  <input
                    aria-label="Percent equivalent"
                    className={cellInput}
                    value={row.percent}
                    placeholder={FIELD_PLACEHOLDERS.percentGrade}
                    onChange={(e) =>
                      updateRow(row.id, { percent: e.target.value })
                    }
                  />
                </td>
                <td className="w-[140px] p-space-1">
                  <input
                    aria-label="Letter equivalent"
                    className={cellInput}
                    value={row.letter}
                    placeholder={FIELD_PLACEHOLDERS.letterGrade}
                    onChange={(e) =>
                      updateRow(row.id, { letter: e.target.value })
                    }
                  />
                </td>
                <td className="min-w-0 p-space-1">
                  <textarea
                    aria-label="Description"
                    className={cellTextarea}
                    value={row.description}
                    onChange={(e) =>
                      updateRow(row.id, { description: e.target.value })
                    }
                    rows={2}
                    placeholder={FIELD_PLACEHOLDERS.gradeDescription}
                  />
                </td>
                <td className="w-10 p-space-1 align-middle">
                  <Button
                    variant="Ghost"
                    size="sm"
                    aria-label="Remove row"
                    disabled={rows.length <= 1}
                    onClick={() => setPendingDeleteId(row.id)}
                  >
                    <Trash2 className="size-3.5 text-status-error" aria-hidden />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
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
          aria-label="Add row"
          title="Add row"
          onClick={addRow}
        >
          <Plus className="size-5" aria-hidden />
        </Button>
      </div>
      </div>
      {/* WHAT: Floating glass popup asking the user to confirm before removing a grade equivalent row. RISK: Medium. */}
      <DeleteConfirmDialog
        open={pendingDeleteId !== null}
        onOpenChange={(next) => {
          if (!next) setPendingDeleteId(null);
        }}
        title="Remove grade equivalent row?"
        description="This row will be removed from your grade equivalent table."
        confirmLabel="Remove row"
        onConfirm={() => {
          if (!pendingDeleteId) return;
          removeRow(pendingDeleteId);
        }}
      />
    </Card>
  );
}
