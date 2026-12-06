"use client";

// WHAT: Editable Table 1 — grade status vs disposition (syllabus Part IV).
// SCREEN: Top table on Grading System tab.
// HOW: Textareas per row; parent passes rows + onChange from grading doc.
// EDIT: Empty row helpers live in lib/domain/grading-template.
// KEEP: Same min-one-row rule as other grading tables.

/**
 * Table 1 — Grade Status & Disposition (editable).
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
  createEmptyStatusRow,
  DEFAULT_GRADING_TEMPLATE,
  type GradeStatusRow,
} from "@/lib/domain/grading-template";
import { FIELD_PLACEHOLDERS } from "@/lib/ui/field-placeholders";
import { cn } from "@/lib/utils";

const cellTextarea = cn(
  "box-border w-full min-w-0 max-w-full min-h-[2.5rem] resize-y rounded-sm border border-transparent bg-transparent px-1.5 py-1",
  "text-ui font-medium leading-snug tracking-tight break-words text-text-primary outline-none",
  "transition-[border-color,background-color] placeholder:text-text-muted",
  "hover:border-border-subtle focus:border-border-focus focus:bg-bg-subtle",
);

export type GradeStatusTableProps = {
  rows: GradeStatusRow[];
  onChange: (rows: GradeStatusRow[]) => void;
};

/** Editable 2-column status / disposition table. */
export function GradeStatusTable({ rows, onChange }: GradeStatusTableProps) {
  function updateRow(id: string, patch: Partial<GradeStatusRow>) {
    onChange(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  function addRow() {
    onChange([...rows, createEmptyStatusRow()]);
  }

  // WHAT: Holds the grade status row ID waiting for delete confirmation. RISK: Low.
  const [pendingDeleteId, setPendingDeleteId] = React.useState<string | null>(
    null,
  );

  function removeRow(id: string) {
    if (rows.length <= 1) return;
    onChange(rows.filter((r) => r.id !== id));
  }

  function reset() {
    onChange(
      DEFAULT_GRADING_TEMPLATE.statusRows.map((r) => ({ ...r, id: r.id })),
    );
  }

  return (
    <Card
      title="Grade Status & Disposition"
      hasHeader
      floating={false}
      className={cn(
        "gs-glass-float-force w-full min-w-0",
        GRADING_CARD_TITLE,
      )}
    >
      <div className="flex w-full min-w-0 flex-col gap-space-3">
        <div className="w-full min-w-0 overflow-x-auto">
          <table className="w-full table-fixed border-collapse text-left">
            <thead>
              <tr className="border-b border-border-subtle bg-bg-subtle">
                <th
                  className={cn(
                    "w-[42%] px-space-2 py-space-2",
                    CALCULATOR_TABLE_HEAD,
                  )}
                >
                  Grade Status
                </th>
                <th
                  className={cn(
                    "w-[42%] px-space-2 py-space-2",
                    CALCULATOR_TABLE_HEAD,
                  )}
                >
                  Disposition
                </th>
                <th className="w-10 px-space-1 py-space-2" aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.id}
                  className="border-b border-border-subtle align-top last:border-b-0"
                >
                  <td className="min-w-0 p-space-1">
                    <textarea
                      aria-label="Grade status"
                      className={cellTextarea}
                      value={row.status}
                      placeholder={FIELD_PLACEHOLDERS.gradeStatus}
                      onChange={(e) =>
                        updateRow(row.id, { status: e.target.value })
                      }
                      rows={3}
                    />
                  </td>
                  <td className="min-w-0 p-space-1">
                    <textarea
                      aria-label="Disposition"
                      className={cellTextarea}
                      value={row.disposition}
                      placeholder={FIELD_PLACEHOLDERS.gradeDisposition}
                      onChange={(e) =>
                        updateRow(row.id, { disposition: e.target.value })
                      }
                      rows={3}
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
                      <Trash2
                        className="size-3.5 text-status-error"
                        aria-hidden
                      />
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
      {/* WHAT: Floating glass popup asking the user to confirm before removing a grade status row. RISK: Medium. */}
      <DeleteConfirmDialog
        open={pendingDeleteId !== null}
        onOpenChange={(next) => {
          if (!next) setPendingDeleteId(null);
        }}
        title="Remove grade status row?"
        description="This row will be removed from your grading status table."
        confirmLabel="Remove row"
        onConfirm={() => {
          if (!pendingDeleteId) return;
          removeRow(pendingDeleteId);
        }}
      />
    </Card>
  );
}
