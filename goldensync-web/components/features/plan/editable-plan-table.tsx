"use client";

// WHAT: Spreadsheet-style learning plan editor with Save → replacePlan API.
// SCREEN: Used on Plan page for live subjects (and empty skeleton).
// RISK: "Done" status syncs checklist — see file header FLOW note.

/**
 * Editable Learning Plan table — add/edit/duplicate week · topic · outcome · activities · status.
 * Status stays checklist-style; Done syncs ChecklistItem via PUT /plan.
 */

import { Check, Copy, Plus, Trash2 } from "lucide-react";
import * as React from "react";
import { createPortal } from "react-dom";

import { Button } from "@/components/core/button";
import { WeekTableHeader } from "@/components/core/week-row";
import { Table } from "@/components/core/table";
import { replacePlan } from "@/lib/api/subjects";
import { FIELD_PLACEHOLDERS } from "@/lib/ui/field-placeholders";
import { cn } from "@/lib/utils";

export type PlanDraftStatus =
  | "Not started"
  | "In progress"
  | "Done"
  | "No class";

export type PlanDraftRow = {
  key: string;
  weekNumber: number;
  topic: string;
  outcome: string;
  activities: string;
  status: PlanDraftStatus;
};

const STATUSES: PlanDraftStatus[] = [
  "Not started",
  "In progress",
  "Done",
  "No class",
];

const cellInput =
  "w-full min-w-0 rounded-sm border border-transparent bg-transparent px-1 py-1.5 text-ui font-medium leading-snug text-text-primary outline-none transition-[border-color,background-color] placeholder:text-text-muted hover:border-border-subtle focus:border-border-focus focus:bg-bg-subtle sm:py-0.5";

type EditablePlanTableProps = {
  subjectId: string;
  initialRows: PlanDraftRow[];
  /** Past semester — browse rows, no save/add/delete. */
  readOnly?: boolean;
  onSaved?: () => void;
};

const MAX_PLAN_ENTRIES = 90;
// KEEP: Cap enforced on add, duplicate, and Add Templates button.

function nextKey() {
  return `draft-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function statusPillClass(status: PlanDraftStatus) {
  if (status === "Done") {
    return "border-tint-success-border bg-tint-success-bg text-status-success";
  }
  if (status === "In progress") {
    return "border-tint-accent-border bg-tint-accent-bg text-accent-primary";
  }
  if (status === "No class") {
    return "border-border-subtle bg-bg-subtle text-text-muted";
  }
  return "border-border-default bg-surface-glass-md text-text-secondary";
}

function StatusIndicator({ status }: { status: PlanDraftStatus }) {
  if (status === "Done") {
    return <Check className="size-3 shrink-0" aria-hidden strokeWidth={2.5} />;
  }
  if (status === "No class") {
    return (
      <span
        aria-hidden
        className="block size-1.5 shrink-0 rounded-full bg-text-muted/60"
      />
    );
  }
  return (
    <span
      aria-hidden
      className={cn(
        "block size-1.5 shrink-0 rounded-full",
        status === "In progress" ? "bg-accent-primary" : "bg-text-muted",
      )}
    />
  );
}

// WHAT: Dropdown for row status — portals menu to document.body for z-index.
// HOW: Closes on outside click, Escape, scroll, or resize.
function StatusPicker({
  value,
  weekNumber,
  onChange,
  disabled,
}: {
  value: PlanDraftStatus;
  weekNumber: number;
  onChange: (status: PlanDraftStatus) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);
  const [menuPos, setMenuPos] = React.useState({ top: 0, left: 0 });
  const rootRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const menuRef = React.useRef<HTMLUListElement>(null);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const placeMenu = React.useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const menuWidth = 152;
    const pad = 8;
    const left = Math.min(
      Math.max(pad, rect.right - menuWidth),
      window.innerWidth - menuWidth - pad,
    );
    const top = Math.min(rect.bottom + 4, window.innerHeight - pad);
    setMenuPos({ top, left });
  }, []);

  React.useEffect(() => {
    if (!open) return;
    placeMenu();
    function onDoc(e: MouseEvent) {
      const t = e.target as Node;
      if (rootRef.current?.contains(t) || menuRef.current?.contains(t)) return;
      setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    function onReposition() {
      placeMenu();
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onReposition);
    window.addEventListener("scroll", onReposition, true);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onReposition);
      window.removeEventListener("scroll", onReposition, true);
    };
  }, [open, placeMenu]);

  const menu =
    open && mounted
      ? createPortal(
          <ul
            ref={menuRef}
            role="listbox"
            className="fixed z-[80] min-w-[9.5rem] overflow-hidden rounded-md border border-border-default bg-bg-elevated py-1 shadow-lg"
            style={{ top: menuPos.top, left: menuPos.left }}
          >
            {STATUSES.map((s) => (
              <li key={s} role="option" aria-selected={s === value}>
                <button
                  type="button"
                  className={cn(
                    "flex w-full items-center gap-1.5 px-space-2 py-2.5 text-left text-ui font-medium leading-none sm:py-1.5",
                    s === value
                      ? "bg-bg-subtle text-text-primary"
                      : "text-text-secondary hover:bg-bg-subtle hover:text-text-primary",
                  )}
                  onClick={() => {
                    onChange(s);
                    setOpen(false);
                  }}
                >
                  <StatusIndicator status={s} />
                  <span className="leading-none">{s}</span>
                </button>
              </li>
            ))}
          </ul>,
          document.body,
        )
      : null;

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={`Week ${weekNumber} status`}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn(
          "inline-flex min-h-11 items-center gap-1 rounded-full border px-space-2 sm:min-h-0 sm:h-5 sm:px-space-1.5",
          "text-ui font-medium leading-none antialiased",
          "outline-none focus-visible:ring-1 focus-visible:ring-border-focus",
          statusPillClass(value),
        )}
        onClick={() => setOpen((o) => !o)}
      >
        <StatusIndicator status={value} />
        <span className="leading-none">
          {value === "No class" ? "No class" : value}
        </span>
      </button>
      {menu}
    </div>
  );
}

export function EditablePlanTable({
  subjectId,
  initialRows,
  readOnly = false,
  onSaved,
}: EditablePlanTableProps) {
  const [rows, setRows] = React.useState<PlanDraftRow[]>(initialRows);
  const [baseline, setBaseline] = React.useState(() =>
    JSON.stringify(initialRows),
  );
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [okMsg, setOkMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    setRows(initialRows);
    setBaseline(JSON.stringify(initialRows));
    setError(null);
    setOkMsg(null);
  }, [initialRows]);

  // HOW: dirty compares full row JSON to baseline — simple but brittle to key order.
  const dirty = JSON.stringify(rows) !== baseline;

  function updateRow(key: string, patch: Partial<PlanDraftRow>) {
    setRows((prev) =>
      prev.map((r) => (r.key === key ? { ...r, ...patch } : r)),
    );
    setOkMsg(null);
  }

  function addTemplate() {
    setRows((prev) => {
      if (prev.length >= MAX_PLAN_ENTRIES) return prev;
      const last = prev[prev.length - 1];
      return [
        ...prev,
        {
          key: nextKey(),
          weekNumber: last?.weekNumber ?? 1,
          topic: "",
          outcome: "",
          activities: "",
          status: "Not started",
        },
      ];
    });
    setError(null);
    setOkMsg(null);
  }

  /** Duplicate row — same week #, copies topic/outcome/activities/status. */
  function duplicateWeek(key: string) {
    setRows((prev) => {
      const source = prev.find((r) => r.key === key);
      if (!source || prev.length >= MAX_PLAN_ENTRIES) return prev;
      const copy: PlanDraftRow = {
        key: nextKey(),
        weekNumber: source.weekNumber,
        topic: source.topic,
        outcome: source.outcome,
        activities: source.activities,
        status: source.status === "Done" ? "Not started" : source.status,
      };
      const idx = prev.findIndex((r) => r.key === key);
      const next = prev.slice();
      next.splice(idx + 1, 0, copy);
      return next;
    });
    setError(null);
    setOkMsg(null);
  }

  function removeWeek(key: string) {
    setRows((prev) => prev.filter((r) => r.key !== key));
    setOkMsg(null);
  }

  async function save() {
    for (const r of rows) {
      if (!Number.isFinite(r.weekNumber) || r.weekNumber < 1 || r.weekNumber > 30) {
        setError("Each week needs a number from 1–30.");
        return;
      }
    }
    setSaving(true);
    setError(null);
    try {
      const saved = await replacePlan(
        subjectId,
        rows.map((r, index) => ({
          weekNumber: r.weekNumber,
          position: index,
          topic: r.topic.trim() || null,
          outcome: r.outcome.trim() || null,
          activities: r.activities.trim() || null,
          status: r.status,
        })),
      );
      const next: PlanDraftRow[] = saved.map((w) => ({
        key: w.id,
        weekNumber: w.weekNumber,
        topic: w.topic ?? "",
        outcome: w.outcome ?? "",
        activities: w.activities ?? "",
        status: w.status,
      }));
      setRows(next);
      setBaseline(JSON.stringify(next));
      setOkMsg("Saved.");
      onSaved?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save plan.");
    } finally {
      setSaving(false);
    }
  }

  const statusMsg = readOnly ? (
    <span className="text-ui text-text-muted">
      Past semester — view only
    </span>
  ) : error ? (
    <span className="text-ui text-status-error">{error}</span>
  ) : okMsg ? (
    <span className="text-ui text-status-success">{okMsg}</span>
  ) : dirty ? (
    <span className="text-ui text-text-muted">Unsaved changes</span>
  ) : null;

  return (
    <div className="flex w-full flex-col gap-space-3">
      <div className="flex w-full flex-col items-stretch gap-space-2 md:flex-row md:flex-wrap md:items-center md:justify-between">
        <p className="w-full text-body-sm text-text-muted md:min-w-0 md:flex-1">
          Same week number can have many rows (topics, outcomes, activities).
          Duplicate keeps the week #. Done ticks Checklist too.
        </p>
        <div className="flex w-full flex-wrap items-center gap-space-2 md:w-auto md:justify-end">
          {statusMsg}
          {!readOnly ? (
            <>
              <Button
                type="button"
                variant="Secondary"
                size="sm"
                onClick={addTemplate}
                disabled={saving || rows.length >= MAX_PLAN_ENTRIES}
              >
                <Plus className="size-3.5" aria-hidden />
                Add Templates
              </Button>
              <Button
                type="button"
                variant="Primary"
                size="sm"
                onClick={() => void save()}
                disabled={saving || !dirty}
              >
                {saving ? "Saving…" : "Save plan"}
              </Button>
            </>
          ) : null}
        </div>
      </div>

      <div className="w-full min-w-0 overflow-x-auto overscroll-x-contain [-webkit-overflow-scrolling:touch]">
        <Table
          header={<WeekTableHeader showDone={false} />}
          className="min-w-0 md:min-w-[640px]"
        >
          {rows.length === 0 ? (
            <div className="px-space-3 py-space-6 text-center text-body-sm text-text-muted">
              No weeks yet. Use Add Templates to start your learning plan.
            </div>
          ) : (
            rows.map((row) => {
              const isNoClass = row.status === "No class";
              function rowActions() {
                return (
                  <div className="flex shrink-0 items-center gap-1">
                    <StatusPicker
                      value={row.status}
                      weekNumber={row.weekNumber}
                      disabled={readOnly || saving}
                      onChange={(status) => updateRow(row.key, { status })}
                    />
                    {!readOnly ? (
                      <button
                        type="button"
                        aria-label={`Duplicate week ${row.weekNumber}`}
                        title="Duplicate week"
                        className="inline-flex size-6 shrink-0 items-center justify-center rounded-sm text-text-muted transition-colors hover:bg-bg-subtle hover:text-text-primary"
                        onClick={() => duplicateWeek(row.key)}
                        disabled={saving || rows.length >= MAX_PLAN_ENTRIES}
                      >
                        <Copy className="size-3.5" aria-hidden />
                      </button>
                    ) : null}
                    {!readOnly ? (
                      <button
                        type="button"
                        aria-label={`Remove week ${row.weekNumber}`}
                        className="inline-flex size-6 shrink-0 items-center justify-center rounded-sm text-text-muted transition-colors hover:bg-bg-subtle hover:text-status-error"
                        onClick={() => removeWeek(row.key)}
                        disabled={saving}
                      >
                        <Trash2 className="size-3.5" aria-hidden />
                      </button>
                    ) : null}
                  </div>
                );
              }

              return (
                <div
                  key={row.key}
                  role="row"
                  className="border-b border-border-subtle"
                >
                  {/* SCREEN: Phone stack — duplicate field blocks vs desktop grid below. */}
                  <div className="flex w-full flex-col gap-space-2 px-space-3 py-space-3 md:hidden">
                    <div className="flex w-full items-center justify-between gap-space-2">
                      <label className="flex min-w-0 items-center gap-space-1">
                        <span className="shrink-0 text-overline text-text-muted">
                          Week
                        </span>
                        <input
                          type="number"
                          min={1}
                          max={30}
                          aria-label="Week number"
                          readOnly={readOnly}
                          disabled={readOnly}
                          className={cn(
                            cellInput,
                            "w-14 font-mono tabular-nums text-text-secondary",
                          )}
                          value={row.weekNumber}
                          onChange={(e) =>
                            updateRow(row.key, {
                              weekNumber: Number(e.target.value) || 1,
                            })
                          }
                        />
                      </label>
                      {rowActions()}
                    </div>
                    <label className="flex w-full min-w-0 flex-col gap-0.5">
                      <span className="text-overline text-text-muted">
                        Topic
                      </span>
                      <input
                        type="text"
                        aria-label={`Week ${row.weekNumber} topic`}
                        placeholder={FIELD_PLACEHOLDERS.weekTopic}
                        disabled={readOnly || isNoClass}
                        className={cn(
                          cellInput,
                          "font-semibold",
                          isNoClass && "text-text-muted",
                        )}
                        value={isNoClass ? "No class" : row.topic}
                        onChange={(e) =>
                          updateRow(row.key, { topic: e.target.value })
                        }
                      />
                    </label>
                    <label className="flex w-full min-w-0 flex-col gap-0.5">
                      <span className="text-overline text-text-muted">
                        Outcome
                      </span>
                      <input
                        type="text"
                        aria-label={`Week ${row.weekNumber} outcome`}
                        placeholder={FIELD_PLACEHOLDERS.weekOutcome}
                        disabled={readOnly || isNoClass}
                        className={cn(
                          cellInput,
                          "font-mono tabular-nums text-text-secondary",
                        )}
                        value={isNoClass ? "" : row.outcome}
                        onChange={(e) =>
                          updateRow(row.key, { outcome: e.target.value })
                        }
                      />
                    </label>
                    <label className="flex w-full min-w-0 flex-col gap-0.5">
                      <span className="text-overline text-text-muted">
                        Activities
                      </span>
                      <input
                        type="text"
                        aria-label={`Week ${row.weekNumber} activities`}
                        placeholder={FIELD_PLACEHOLDERS.weekActivities}
                        disabled={readOnly || isNoClass}
                        className={cn(cellInput, "text-text-secondary")}
                        value={isNoClass ? "" : row.activities}
                        onChange={(e) =>
                          updateRow(row.key, { activities: e.target.value })
                        }
                      />
                    </label>
                  </div>

                  {/* Desktop grid */}
                  <div className="hidden min-w-[760px] grid-cols-[minmax(3rem,0.7fr)_minmax(0,2.2fr)_minmax(0,1.1fr)_minmax(0,1.2fr)_minmax(0,1.15fr)] items-center gap-x-space-3 px-space-3 py-space-1 md:grid">
                    <div className="min-w-0">
                      <input
                        type="number"
                        min={1}
                        max={30}
                        aria-label="Week number"
                        placeholder={FIELD_PLACEHOLDERS.weekNumber}
                        readOnly={readOnly}
                        disabled={readOnly}
                        className={cn(
                          cellInput,
                          "font-mono tabular-nums text-text-secondary",
                        )}
                        value={row.weekNumber}
                        onChange={(e) =>
                          updateRow(row.key, {
                            weekNumber: Number(e.target.value) || 1,
                          })
                        }
                      />
                    </div>
                    <div className="min-w-0">
                      <input
                        type="text"
                        aria-label={`Week ${row.weekNumber} topic`}
                        placeholder={FIELD_PLACEHOLDERS.weekTopic}
                        disabled={readOnly || isNoClass}
                        className={cn(
                          cellInput,
                          "font-semibold",
                          isNoClass && "text-text-muted",
                        )}
                        value={isNoClass ? "No class" : row.topic}
                        onChange={(e) =>
                          updateRow(row.key, { topic: e.target.value })
                        }
                      />
                    </div>
                    <div className="min-w-0">
                      <input
                        type="text"
                        aria-label={`Week ${row.weekNumber} outcome`}
                        placeholder={FIELD_PLACEHOLDERS.weekOutcome}
                        disabled={readOnly || isNoClass}
                        className={cn(
                          cellInput,
                          "font-mono tabular-nums text-text-secondary",
                        )}
                        value={isNoClass ? "" : row.outcome}
                        onChange={(e) =>
                          updateRow(row.key, { outcome: e.target.value })
                        }
                      />
                    </div>
                    <div className="min-w-0">
                      <input
                        type="text"
                        aria-label={`Week ${row.weekNumber} activities`}
                        placeholder={FIELD_PLACEHOLDERS.weekActivities}
                        disabled={readOnly || isNoClass}
                        className={cn(cellInput, "text-text-secondary")}
                        value={isNoClass ? "" : row.activities}
                        onChange={(e) =>
                          updateRow(row.key, { activities: e.target.value })
                        }
                      />
                    </div>
                    <div className="flex min-w-0 items-center justify-end gap-1">
                      {rowActions()}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </Table>
      </div>
    </div>
  );
}
