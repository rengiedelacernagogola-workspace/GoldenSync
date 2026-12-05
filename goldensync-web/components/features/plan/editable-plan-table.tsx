"use client";

// WHAT: Spreadsheet-style learning plan editor with Save → replacePlan API.
// SCREEN: Used on Plan page for live subjects (and empty skeleton).
// RISK: "Done" status syncs checklist — see file header FLOW note.

/**
 * Editable Learning Plan table — add/edit week · topic · outcome · activities · status.
 * Status stays checklist-style; Done syncs ChecklistItem via PUT /plan.
 */

import {
  Check,
  ChevronDown,
  Lock,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import * as React from "react";
import { createPortal } from "react-dom";

import { Button } from "@/components/core/button";
import { WeekTableHeader } from "@/components/core/week-row";
import { Table } from "@/components/core/table";
import { DeleteConfirmDialog } from "@/components/ui/alert-dialog";
import { toast } from "@/components/ui/toast";
import { FieldTooltip } from "@/components/ui/tooltip";
import { postActivity } from "@/lib/api/activity";
import { replacePlan } from "@/lib/api/subjects";
import {
  computeEffectiveWeekStatus,
  computeUnlockedFlags,
  isUnlockingStatus,
  loadWeekTrackerMeta,
  saveWeekTrackerMeta,
  type TrackerWeekStatus,
  type WeekTrackerStore,
} from "@/lib/domain/weekly-topic-tracker";
import { replacePlanSchema } from "@/lib/validation/plan";
import { FIELD_PLACEHOLDERS } from "@/lib/ui/field-placeholders";
import { cn } from "@/lib/utils";

export type PlanDraftStatus =
  | "Not started"
  | "In progress"
  | "Done"
  | "No class";

/** WHAT: Display status in the tracker, adding Skip on top of the API PlanDraftStatus values. RISK: Low. */
type TrackerDisplayStatus = PlanDraftStatus | "Skip";

export type PlanDraftRow = {
  key: string;
  weekNumber: number;
  topic: string;
  outcome: string;
  activities: string;
  status: PlanDraftStatus;
};

// WHAT: Only user-choosable statuses in the dropdown. "In progress" and "Done" are auto-labeled by the system from subtopic progress; "Skip" is removed. RISK: Low.
const TRACKER_STATUSES: TrackerDisplayStatus[] = [
  "Not started",
  "No class",
];

function toTrackerStatus(s: TrackerDisplayStatus): TrackerWeekStatus {
  if (s === "Done") return "DONE";
  if (s === "In progress") return "IN_PROGRESS";
  if (s === "Skip") return "SKIP";
  if (s === "No class") return "NO_CLASS";
  return "NOT_STARTED";
}

function fromTrackerStatus(s: TrackerWeekStatus): TrackerDisplayStatus {
  if (s === "DONE") return "Done";
  if (s === "IN_PROGRESS") return "In progress";
  if (s === "SKIP") return "Skip";
  if (s === "NO_CLASS") return "No class";
  return "Not started";
}

// WHAT: Shared desktop column template for the plan header and rows. Last column is fixed 17.25rem so Subtopics, Status/Locked, Undo, and Trash align vertically across every row. RISK: Low.
const PLAN_GRID_CLASS =
  "min-w-[840px] grid-cols-[minmax(3rem,0.7fr)_minmax(0,2.2fr)_minmax(0,1.1fr)_minmax(0,1.2fr)_17.25rem]";

const cellInput =
  "w-full min-w-0 min-h-11 rounded-sm border border-transparent bg-transparent px-2 py-2 text-base font-medium leading-snug text-text-primary outline-none transition-[border-color,background-color] placeholder:text-text-muted hover:border-border-subtle focus:border-border-focus focus:bg-bg-subtle md:min-h-0 md:px-1 md:py-0.5 md:text-ui";

// WHAT: Red outline highlight applied to empty plan inputs when the user tries to save. RISK: Low.
const emptyCellInput =
  "border-[#f87171] bg-[#f87171]/10 ring-1 ring-[#f87171]/60 focus:border-[#f87171]";

type EditablePlanTableProps = {
  subjectId: string;
  initialRows: PlanDraftRow[];
  /** Past semester — browse rows, no save/add/delete. */
  readOnly?: boolean;
  onSaved?: () => void;
};

const MAX_PLAN_ENTRIES = 90;
// KEEP: Cap enforced on Add Week and the Add Templates button.

function nextKey() {
  return `draft-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

// WHAT: Status badge colors — Done = green, In Progress = amber, Not Started = gray, Skip = blue, No Class = orange. RISK: Low.
function statusPillClass(status: TrackerDisplayStatus) {
  if (status === "Done") {
    return "border-tint-success-border bg-tint-success-bg text-status-success";
  }
  if (status === "In progress") {
    return "border-amber-400/50 bg-amber-500/15 text-amber-300";
  }
  if (status === "Skip") {
    return "border-sky-400/50 bg-sky-500/15 text-sky-300";
  }
  if (status === "No class") {
    return "border-orange-400/50 bg-orange-500/15 text-orange-300";
  }
  return "border-border-default bg-surface-glass-md text-text-secondary";
}

function StatusIndicator({ status }: { status: TrackerDisplayStatus }) {
  if (status === "Done") {
    return <Check className="size-3 shrink-0" aria-hidden strokeWidth={2.5} />;
  }
  if (status === "Skip") {
    return (
      <span
        aria-hidden
        className="block size-1.5 shrink-0 rounded-full bg-sky-400"
      />
    );
  }
  if (status === "No class") {
    return (
      <span
        aria-hidden
        className="block size-1.5 shrink-0 rounded-full bg-orange-400"
      />
    );
  }
  return (
    <span
      aria-hidden
      className={cn(
        "block size-1.5 shrink-0 rounded-full",
        status === "In progress" ? "bg-amber-400" : "bg-text-muted",
      )}
    />
  );
}

// WHAT: Dropdown for row status — portals menu to document.body for z-index.
// HOW: Closes on outside click, Escape, scroll, or resize.
function StatusPicker({
  value,
  weekNumber,
  hasSubtopics,
  onChange,
  disabled,
}: {
  value: TrackerDisplayStatus;
  weekNumber: number;
  hasSubtopics?: boolean;
  onChange: (status: TrackerDisplayStatus) => void;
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
            className="gs-glass gs-glass-overlay gs-choice-wheel gs-choice-wheel-list fixed z-[200] min-w-[9.5rem] rounded-[18px] ring-1 ring-white/15 bg-[color-mix(in_srgb,var(--bg-overlay)_78%,transparent)] ![backdrop-filter:blur(18px)_saturate(140%)] ![-webkit-backdrop-filter:blur(18px)_saturate(140%)] !shadow-none"
            style={{ top: menuPos.top, left: menuPos.left }}
          >
            {TRACKER_STATUSES.map((s) => {
              const selected = s === value;
              return (
              <li key={s} role="option" aria-selected={selected}>
                <button
                  type="button"
                  data-selected={selected ? "true" : undefined}
                  className={cn(
                    "gs-choice-row relative flex w-full items-center justify-center gap-1.5 rounded-[12px] px-8 py-2 text-center text-ui font-medium leading-none",
                    selected ? "text-text-primary" : "text-text-secondary/85",
                  )}
                  onClick={() => {
                    onChange(s);
                    setOpen(false);
                  }}
                >
                  <StatusIndicator status={s} />
                  <span className="leading-none">{s}</span>
                  {selected ? (
                    <Check
                      aria-hidden
                      className="pointer-events-none absolute right-2 size-4 text-status-success"
                      strokeWidth={3}
                    />
                  ) : null}
                </button>
              </li>
              );
            })}
          </ul>,
          document.body,
        )
      : null;

  return (
    <div ref={rootRef} className="relative shrink-0 md:w-full">
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={`Week ${weekNumber} status`}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn(
          "inline-flex min-h-11 items-center gap-1 rounded-full border px-space-2 md:h-6 md:min-h-0 md:w-full md:justify-center md:px-2",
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

  // WHAT: Holds the week row key waiting for delete confirmation. RISK: Low.
  const [pendingDeleteKey, setPendingDeleteKey] = React.useState<string | null>(
    null,
  );
  // WHAT: Holds a subtopic waiting for delete confirmation. RISK: Low.
  const [pendingDeleteSubtopic, setPendingDeleteSubtopic] = React.useState<{
    rowKey: string;
    subtopicId: string;
    title: string;
  } | null>(null);
  // WHAT: LocalStorage-backed subtopics, Skip flags, and Undo state per week row. RISK: Low.
  const [trackerStore, setTrackerStore] = React.useState<WeekTrackerStore>(() =>
    loadWeekTrackerMeta(subjectId),
  );
  // WHAT: Holds the week row key whose floating Subtopics glass panel is currently open (keeps the table from stretching). RISK: Low.
  const [activeSubtopicsKey, setActiveSubtopicsKey] = React.useState<
    string | null
  >(null);
  const [subtopicDrafts, setSubtopicDrafts] = React.useState<
    Record<string, string>
  >({});

  React.useEffect(() => {
    if (!activeSubtopicsKey) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setActiveSubtopicsKey(null);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [activeSubtopicsKey]);

  const updateTrackerMeta = React.useCallback(
    (
      rowKey: string,
      updater: (
        prev: WeekTrackerStore[string] | undefined,
      ) => WeekTrackerStore[string],
    ) => {
      setTrackerStore((prev) => {
        const next = { ...prev, [rowKey]: updater(prev[rowKey]) };
        saveWeekTrackerMeta(subjectId, next);
        return next;
      });
    },
    [subjectId],
  );

  // WHAT: Effective status for each week (auto-computed from subtopics or Skip/No Class) + strict sequential unlock flags. RISK: Low.
  const effectiveStatuses = React.useMemo(
    () =>
      rows.map((row) =>
        computeEffectiveWeekStatus(
          toTrackerStatus(row.status),
          trackerStore[row.key],
        ),
      ),
    [rows, trackerStore],
  );
  const unlockedFlags = React.useMemo(
    () => computeUnlockedFlags(effectiveStatuses),
    [effectiveStatuses],
  );
  const completedWeeksCount = React.useMemo(
    () => effectiveStatuses.filter((s) => isUnlockingStatus(s)).length,
    [effectiveStatuses],
  );
  const progressPercent =
    rows.length > 0 ? Math.round((completedWeeksCount / rows.length) * 100) : 0;

  function handleStatusChange(row: PlanDraftRow, nextDisplay: TrackerDisplayStatus) {
    const currentEffective = computeEffectiveWeekStatus(
      toTrackerStatus(row.status),
      trackerStore[row.key],
    );

    if (nextDisplay === "Skip") {
      updateTrackerMeta(row.key, (prev) => ({
        subtopics: prev?.subtopics ?? [],
        skipped: true,
        previousStatus:
          currentEffective !== "SKIP" && currentEffective !== "NO_CLASS"
            ? currentEffective
            : (prev?.previousStatus ?? "NOT_STARTED"),
      }));
      return;
    }

    if (nextDisplay === "No class") {
      updateTrackerMeta(row.key, (prev) => ({
        subtopics: prev?.subtopics ?? [],
        skipped: false,
        previousStatus:
          currentEffective !== "SKIP" && currentEffective !== "NO_CLASS"
            ? currentEffective
            : (prev?.previousStatus ?? "NOT_STARTED"),
      }));
      updateRow(row.key, { status: "No class" });
      return;
    }

    updateTrackerMeta(row.key, (prev) => ({
      subtopics: prev?.subtopics ?? [],
      skipped: false,
      previousStatus: undefined,
    }));
    updateRow(row.key, { status: nextDisplay });
  }

  function handleUndoSkipOrNoClass(row: PlanDraftRow) {
    const prevSaved = trackerStore[row.key]?.previousStatus ?? "NOT_STARTED";
    const restoredDisplay = fromTrackerStatus(prevSaved);
    updateTrackerMeta(row.key, (prev) => ({
      subtopics: prev?.subtopics ?? [],
      skipped: false,
      previousStatus: undefined,
    }));
    if (restoredDisplay !== "Skip") {
      updateRow(row.key, { status: restoredDisplay });
    }
  }

  function handleAddSubtopic(rowKey: string) {
    const title = (subtopicDrafts[rowKey] ?? "").trim();
    if (!title) return;
    const newSub = {
      id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      done: false,
    };
    updateTrackerMeta(rowKey, (prev) => ({
      ...prev,
      subtopics: [...(prev?.subtopics ?? []), newSub],
    }));
    setSubtopicDrafts((prev) => ({ ...prev, [rowKey]: "" }));
  }

  function handleToggleSubtopic(row: PlanDraftRow, subtopicId: string) {
    const currentSubs = trackerStore[row.key]?.subtopics ?? [];
    const nextSubs = currentSubs.map((s) =>
      s.id === subtopicId ? { ...s, done: !s.done } : s,
    );
    updateTrackerMeta(row.key, (prev) => ({
      ...prev,
      subtopics: nextSubs,
    }));
    // Sync manual draft status with auto-computed subtopic completion so Save plan persists Done/In progress.
    const allDone = nextSubs.length > 0 && nextSubs.every((s) => s.done);
    const anyDone = nextSubs.some((s) => s.done);
    if (!trackerStore[row.key]?.skipped && row.status !== "No class") {
      updateRow(row.key, {
        status: allDone ? "Done" : anyDone ? "In progress" : "Not started",
      });
    }
  }

  function handleDeleteSubtopic(rowKey: string, subtopicId: string) {
    const currentSubs = trackerStore[rowKey]?.subtopics ?? [];
    const nextSubs = currentSubs.filter((s) => s.id !== subtopicId);
    updateTrackerMeta(rowKey, (prev) => ({
      ...prev,
      subtopics: nextSubs,
    }));
  }

  function removeWeek(key: string) {
    setRows((prev) => prev.filter((r) => r.key !== key));
    setOkMsg(null);
  }

  // WHAT: Tracks whether the user tried to save so empty inputs highlight with a red outline. RISK: Low.
  const [attemptedSave, setAttemptedSave] = React.useState(false);

  // WHAT: Only unlocked "In progress" weeks must have Topic, Outcome, and Activities filled before saving. Locked and other statuses are not checked. RISK: Low.
  function requiresFilledFields(index: number) {
    const unlocked = unlockedFlags[index] ?? true;
    const display = fromTrackerStatus(effectiveStatuses[index] ?? "NOT_STARTED");
    return unlocked && display === "In progress";
  }

  async function save() {
    setAttemptedSave(true);
    // WHAT: Block saving when an unlocked "In progress" row has an empty Topic, Outcome, or Activities field. RISK: Low.
    const hasEmptyFields = rows.some(
      (r, index) =>
        requiresFilledFields(index) &&
        (!r.topic.trim() || !r.outcome.trim() || !r.activities.trim()),
    );
    if (hasEmptyFields) {
      const msg = "Please fill in all empty fields highlighted in red before saving.";
      setError(msg);
      toast.add({
        title: "Cannot save empty fields",
        description: msg,
        type: "error",
      });
      return;
    }

    // HOW: Same replacePlanSchema the server uses; the first message is shown in the status line.
    const weeks = rows.map((r, index) => ({
      weekNumber: r.weekNumber,
      position: index,
      topic: r.topic.trim() || null,
      outcome: r.outcome.trim() || null,
      activities: r.activities.trim() || null,
      status: r.status,
    }));
    const check = replacePlanSchema.safeParse({ weeks });
    if (!check.success) {
      setError(check.error.issues[0]?.message ?? "Check the plan.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const saved = await replacePlan(subjectId, weeks);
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
      setAttemptedSave(false);
      setOkMsg("Saved.");
      /* WHAT: Confirm learning plan save with a floating glass toast. RISK: Low */
      toast.add({
        title: "Learning plan saved",
        description: `${next.length} week row${next.length === 1 ? "" : "s"} updated.`,
        type: "success",
      });
      const doneCount = next.filter((r) => r.status === "Done").length;
      void postActivity({
        kind: "system",
        title: "Learning plan updated",
        detail:
          doneCount > 0
            ? `${next.length} week${next.length === 1 ? "" : "s"} saved · ${doneCount} done`
            : `${next.length} week${next.length === 1 ? "" : "s"} saved`,
        entity: "Subject",
        entityId: subjectId,
      }).catch(() => {});
      onSaved?.();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not save plan.";
      setError(msg);
      toast.add({
        title: "Could not save plan",
        description: msg,
        type: "error",
      });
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
      {/* WHAT: Single progress card (merged with the old page-level card) showing completed weeks (Done, Skip, No class), a bar, the helper note, and the Add Week / Save plan actions. RISK: Low. */}
      <div className="gs-glass flex w-full flex-col gap-space-3 rounded-[24px] p-space-4 sm:p-space-6">
        <div className="flex flex-wrap items-center justify-between gap-space-2">
          {/* WHAT: Header and gold progress count share one line, centered on the same axis. RISK: Low. */}
          <div className="flex min-w-0 flex-wrap items-center gap-x-space-2 gap-y-space-1">
            <span className="text-sm font-semibold text-white">
              Weekly Syllabus Progress
            </span>
            {/* WHAT: Bold arrow between the header and the progress count. RISK: Low. */}
            <span aria-hidden className="text-sm font-bold text-white">
              -&gt;
            </span>
            <span className="text-sm font-semibold text-brand-gold">
              {completedWeeksCount} of {rows.length} week
              {rows.length === 1 ? "" : "s"} completed ({progressPercent}%)
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-space-2">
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
                  Add Week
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
        <div
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Weekly syllabus completion progress"
          className="h-2 w-full overflow-hidden rounded-full bg-white/10"
        >
          <div
            className="h-full rounded-full bg-accent-primary transition-[width] duration-300 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <p className="text-xs leading-5 text-white/70">
          Done, Skip, and No class weeks count as completed. Status does not
          change your grades.
        </p>
      </div>

      <div className="w-full min-w-0 overflow-x-auto overscroll-x-contain [-webkit-overflow-scrolling:touch]">
        <Table
          header={
            // WHAT: Same column template as the rows below so headers line up; last column sizes to its content so the actions never spill into Activities. RISK: Low.
            <WeekTableHeader
              showDone={false}
              className={PLAN_GRID_CLASS}
            />
          }
          className="min-w-0 md:min-w-[640px]"
        >
          {rows.length === 0 ? (
            <div className="px-space-3 py-space-6 text-center text-body-sm text-text-muted">
              No weeks yet. Use Add Templates to start your learning plan.
            </div>
          ) : (
            rows.map((row, rowIndex) => {
              const effectiveStatus = effectiveStatuses[rowIndex] ?? "NOT_STARTED";
              const displayStatus = fromTrackerStatus(effectiveStatus);
              const isUnlocked = unlockedFlags[rowIndex] ?? true;
              const isLocked = !isUnlocked;
              const isNoClass = displayStatus === "No class";
              const isSkipped = displayStatus === "Skip";
              // WHAT: Red outline only for rows the save check applies to (unlocked "In progress"). RISK: Low.
              const mustFill = attemptedSave && requiresFilledFields(rowIndex);
              const topicEmpty = mustFill && !row.topic.trim();
              const outcomeEmpty = mustFill && !row.outcome.trim();
              const activitiesEmpty = mustFill && !row.activities.trim();
              const subtopics = trackerStore[row.key]?.subtopics ?? [];
              const subDoneCount = subtopics.filter((s) => s.done).length;
              const isExpanded = activeSubtopicsKey === row.key && isUnlocked;

              function rowActions() {
                return (
                  <div className="flex shrink-0 flex-wrap items-center gap-2 md:grid md:w-full md:grid-cols-[5.75rem_7.25rem_1.5rem_1.5rem] md:items-center md:gap-1.5">
                    {/* WHAT: Opens the floating glass Subtopics panel for this week so the table never stretches. RISK: Low. */}
                    <button
                      type="button"
                      disabled={isLocked}
                      aria-expanded={isExpanded}
                      aria-label={`Open subtopics for week ${row.weekNumber}`}
                      onClick={() =>
                        setActiveSubtopicsKey((prev) =>
                          prev === row.key ? null : row.key,
                        )
                      }
                      className={cn(
                        "inline-flex min-h-11 shrink-0 items-center justify-between gap-1 rounded-full border border-white/15 bg-white/8 px-3 text-xs font-medium text-white/85 transition-colors md:h-6 md:min-h-0 md:w-full md:px-2",
                        isLocked
                          ? "cursor-not-allowed opacity-50"
                          : "hover:border-white/30 hover:bg-white/15",
                      )}
                    >
                      <span className="truncate">
                        {subtopics.length > 0
                          ? `${subDoneCount}/${subtopics.length}`
                          : "Subtopics"}
                      </span>
                      <ChevronDown
                        className={cn(
                          "size-3 shrink-0 transition-transform duration-150",
                          isExpanded && "rotate-180",
                        )}
                        aria-hidden
                      />
                    </button>

                    {isLocked ? (
                      <span
                        title="Complete or mark the previous week No Class to unlock"
                        className="inline-flex h-6 items-center justify-center gap-1 rounded-full border border-white/15 bg-white/5 px-2 text-xs font-medium text-white/60 md:w-full"
                      >
                        <Lock className="size-3 shrink-0" aria-hidden />
                        Locked
                      </span>
                    ) : (
                      <StatusPicker
                        value={displayStatus}
                        weekNumber={row.weekNumber}
                        hasSubtopics={subtopics.length > 0}
                        disabled={readOnly || saving || isLocked}
                        onChange={(nextStatus) =>
                          handleStatusChange(row, nextStatus)
                        }
                      />
                    )}

                    {/* WHAT: Undo button appears when a week is marked Skip or No Class; empty slot keeps Trash aligned on desktop. RISK: Low. */}
                    {!readOnly && !isLocked && (isSkipped || isNoClass) ? (
                      <button
                        type="button"
                        aria-label={`Undo ${displayStatus} for week ${row.weekNumber}`}
                        title="Undo Skip / No Class"
                        onClick={() => handleUndoSkipOrNoClass(row)}
                        className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-white/75 transition-colors hover:bg-white/10 hover:text-white md:size-6 md:rounded-sm"
                      >
                        <RotateCcw className="size-4 md:size-3.5" aria-hidden />
                      </button>
                    ) : (
                      <span className="hidden md:block" aria-hidden />
                    )}

                    {!readOnly ? (
                      <button
                        type="button"
                        aria-label={`Remove week ${row.weekNumber}`}
                        className="pointer-events-auto inline-flex size-11 shrink-0 items-center justify-center rounded-md text-text-muted transition-colors hover:bg-bg-subtle hover:text-status-error disabled:opacity-40 md:size-6 md:rounded-sm"
                        onClick={() => setPendingDeleteKey(row.key)}
                        disabled={saving}
                      >
                        <Trash2 className="size-4 md:size-3.5 text-status-error" aria-hidden />
                      </button>
                    ) : null}
                  </div>
                );
              }

              return (
                <div
                  key={row.key}
                  role="row"
                  className={cn(
                    "border-b border-border-subtle transition-opacity",
                    isLocked && "pointer-events-none opacity-50",
                  )}
                >
                  {/* SCREEN: Phone stack — duplicate field blocks vs desktop grid below. */}
                  <div className="flex w-full flex-col gap-space-2 px-space-3 py-space-3 md:hidden">
                    <div className="flex w-full items-center justify-between gap-space-2">
                      <label className="flex min-w-0 items-center gap-space-1">
                        <span className="shrink-0 text-overline text-text-muted">
                          Week
                        </span>
                        <FieldTooltip tip="Week number (1–30)" className="w-14">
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
                        </FieldTooltip>
                      </label>
                      {rowActions()}
                    </div>
                    <label className="flex w-full min-w-0 flex-col gap-0.5">
                      <span className="text-overline text-text-muted">
                        Topic
                      </span>
                      <FieldTooltip tip={`Week ${row.weekNumber} topic`}>
                        <input
                          type="text"
                          aria-label={`Week ${row.weekNumber} topic`}
                          placeholder={FIELD_PLACEHOLDERS.weekTopic}
                          disabled={readOnly || isNoClass || isLocked}
                          aria-invalid={topicEmpty || undefined}
                          className={cn(
                            cellInput,
                            "font-semibold",
                            isNoClass && "text-text-muted",
                            topicEmpty && emptyCellInput,
                          )}
                          value={isNoClass ? "No class" : row.topic}
                          onChange={(e) =>
                            updateRow(row.key, { topic: e.target.value })
                          }
                        />
                      </FieldTooltip>
                    </label>
                    <label className="flex w-full min-w-0 flex-col gap-0.5">
                      <span className="text-overline text-text-muted">
                        Outcome
                      </span>
                      <FieldTooltip tip={`Week ${row.weekNumber} learning outcome`}>
                        <input
                          type="text"
                          aria-label={`Week ${row.weekNumber} outcome`}
                          placeholder={FIELD_PLACEHOLDERS.weekOutcome}
                          disabled={readOnly || isNoClass || isLocked}
                          aria-invalid={outcomeEmpty || undefined}
                          className={cn(
                            cellInput,
                            "font-mono tabular-nums text-text-secondary",
                            outcomeEmpty && emptyCellInput,
                          )}
                          value={isNoClass ? "" : row.outcome}
                          onChange={(e) =>
                            updateRow(row.key, { outcome: e.target.value })
                          }
                        />
                      </FieldTooltip>
                    </label>
                    <label className="flex w-full min-w-0 flex-col gap-0.5">
                      <span className="text-overline text-text-muted">
                        Activities
                      </span>
                      <FieldTooltip tip={`Week ${row.weekNumber} activities`}>
                        <input
                          type="text"
                          aria-label={`Week ${row.weekNumber} activities`}
                          placeholder={FIELD_PLACEHOLDERS.weekActivities}
                          disabled={readOnly || isNoClass || isLocked}
                          aria-invalid={activitiesEmpty || undefined}
                          className={cn(
                            cellInput,
                            "text-text-secondary",
                            activitiesEmpty && emptyCellInput,
                          )}
                          value={isNoClass ? "" : row.activities}
                          onChange={(e) =>
                            updateRow(row.key, { activities: e.target.value })
                          }
                        />
                      </FieldTooltip>
                    </label>
                  </div>

                  {/* Desktop grid */}
                  <div className={cn("hidden items-center gap-x-space-3 px-space-3 py-space-1 md:grid", PLAN_GRID_CLASS)}>
                    <div className="min-w-0">
                      <FieldTooltip tip="Week number (1–30)">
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
                      </FieldTooltip>
                    </div>
                    <div className="min-w-0">
                      <FieldTooltip tip={`Week ${row.weekNumber} topic`}>
                        <input
                          type="text"
                          aria-label={`Week ${row.weekNumber} topic`}
                          placeholder={FIELD_PLACEHOLDERS.weekTopic}
                          disabled={readOnly || isNoClass || isLocked}
                          aria-invalid={topicEmpty || undefined}
                          className={cn(
                            cellInput,
                            "font-semibold",
                            isNoClass && "text-text-muted",
                            topicEmpty && emptyCellInput,
                          )}
                          value={isNoClass ? "No class" : row.topic}
                          onChange={(e) =>
                            updateRow(row.key, { topic: e.target.value })
                          }
                        />
                      </FieldTooltip>
                    </div>
                    <div className="min-w-0">
                      <FieldTooltip tip={`Week ${row.weekNumber} learning outcome`}>
                        <input
                          type="text"
                          aria-label={`Week ${row.weekNumber} outcome`}
                          placeholder={FIELD_PLACEHOLDERS.weekOutcome}
                          disabled={readOnly || isNoClass || isLocked}
                          aria-invalid={outcomeEmpty || undefined}
                          className={cn(
                            cellInput,
                            "font-mono tabular-nums text-text-secondary",
                            outcomeEmpty && emptyCellInput,
                          )}
                          value={isNoClass ? "" : row.outcome}
                          onChange={(e) =>
                            updateRow(row.key, { outcome: e.target.value })
                          }
                        />
                      </FieldTooltip>
                    </div>
                    <div className="min-w-0">
                      <FieldTooltip tip={`Week ${row.weekNumber} activities`}>
                        <input
                          type="text"
                          aria-label={`Week ${row.weekNumber} activities`}
                          placeholder={FIELD_PLACEHOLDERS.weekActivities}
                          disabled={readOnly || isNoClass || isLocked}
                          aria-invalid={activitiesEmpty || undefined}
                          className={cn(
                            cellInput,
                            "text-text-secondary",
                            activitiesEmpty && emptyCellInput,
                          )}
                          value={isNoClass ? "" : row.activities}
                          onChange={(e) =>
                            updateRow(row.key, { activities: e.target.value })
                          }
                        />
                      </FieldTooltip>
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
      {/* WHAT: Floating tinted glass Subtopics panel rendered in a portal so adding/viewing subtopics never stretches the plan table. RISK: Low. */}
      {(() => {
        if (typeof document === "undefined" || !activeSubtopicsKey) return null;
        const activeRowIndex = rows.findIndex(
          (r) => r.key === activeSubtopicsKey,
        );
        if (activeRowIndex < 0) return null;
        const activeRow = rows[activeRowIndex];
        const activeUnlocked = unlockedFlags[activeRowIndex] ?? true;
        if (!activeUnlocked) return null;
        const activeSubtopics = trackerStore[activeRow.key]?.subtopics ?? [];
        const activeDoneCount = activeSubtopics.filter((s) => s.done).length;

        return createPortal(
          <div className="fixed inset-0 z-[115] flex items-center justify-center p-4">
            <button
              type="button"
              aria-label="Close subtopics"
              onClick={() => setActiveSubtopicsKey(null)}
              className="gs-overlay-backdrop fixed inset-0"
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Week ${activeRow.weekNumber} subtopics`}
              className="gs-glass gs-glass-overlay relative z-10 flex max-h-[80vh] w-[min(480px,calc(100%-32px))] flex-col gap-4 overflow-y-auto rounded-[24px] border border-[var(--glass-border)] p-6 text-white shadow-[0_24px_64px_rgba(0,0,0,0.52)]"
            >
              <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-display text-base font-semibold text-white">
                    Week {activeRow.weekNumber} Subtopics
                  </h3>
                  <p className="truncate text-xs text-white/65">
                    {activeRow.topic.trim() || "Untitled topic"} ·{" "}
                    {activeDoneCount}/{activeSubtopics.length} done
                  </p>
                </div>
                <Button
                  type="button"
                  variant="IconOnly"
                  size="md"
                  aria-label="Close subtopics"
                  onClick={() => setActiveSubtopicsKey(null)}
                >
                  <X className="size-5" aria-hidden />
                </Button>
              </div>

              {activeSubtopics.length === 0 ? (
                <p className="py-2 text-center text-sm text-white/65">
                  No subtopics yet. Add subtopics below, or mark this week Done
                  manually.
                </p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {activeSubtopics.map((sub) => (
                    <li
                      key={sub.id}
                      className="flex items-center justify-between gap-2 rounded-[14px] border border-white/10 bg-white/5 px-3 py-2.5"
                    >
                      <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-sm text-white">
                        <input
                          type="checkbox"
                          checked={sub.done}
                          disabled={readOnly}
                          onChange={() =>
                            handleToggleSubtopic(activeRow, sub.id)
                          }
                          className="size-4 accent-emerald-500"
                        />
                        <span
                          className={cn(
                            "min-w-0 flex-1 break-words",
                            sub.done && "text-white/55 line-through",
                          )}
                        >
                          {sub.title}
                        </span>
                      </label>
                      {!readOnly ? (
                        <button
                          type="button"
                          aria-label={`Delete subtopic ${sub.title}`}
                          onClick={() =>
                            setPendingDeleteSubtopic({
                              rowKey: activeRow.key,
                              subtopicId: sub.id,
                              title: sub.title,
                            })
                          }
                          className="inline-flex size-8 shrink-0 items-center justify-center rounded-[10px] text-white/60 transition-colors hover:bg-white/10 hover:text-[#fca5a5]"
                        >
                          <Trash2 className="size-4 text-status-error" aria-hidden />
                        </button>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}

              {!readOnly ? (
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={subtopicDrafts[activeRow.key] ?? ""}
                    onChange={(e) =>
                      setSubtopicDrafts((prev) => ({
                        ...prev,
                        [activeRow.key]: e.target.value,
                      }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddSubtopic(activeRow.key);
                      }
                    }}
                    placeholder="Add a subtopic..."
                    aria-label={`Add subtopic for week ${activeRow.weekNumber}`}
                    className="h-11 min-w-0 flex-1 rounded-[14px] border border-[var(--glass-input-border)] bg-[var(--glass-input-bg)] px-3 text-sm text-white placeholder:text-white/55 outline-none focus:border-border-focus"
                  />
                  <Button
                    type="button"
                    variant="Primary"
                    size="md"
                    onClick={() => handleAddSubtopic(activeRow.key)}
                  >
                    <Plus className="size-4" aria-hidden />
                    Add
                  </Button>
                </div>
              ) : null}
            </div>
          </div>,
          document.body,
        );
      })()}
      {/* WHAT: Floating glass popup asking the user to confirm before removing a week row. RISK: Medium. */}
      <DeleteConfirmDialog
        open={pendingDeleteKey !== null}
        onOpenChange={(next) => {
          if (!next) setPendingDeleteKey(null);
        }}
        title="Remove week row?"
        description="This week row will be removed from your draft plan. Save to apply."
        confirmLabel="Remove week"
        onConfirm={() => {
          if (!pendingDeleteKey) return;
          removeWeek(pendingDeleteKey);
        }}
      />
      {/* WHAT: Floating glass popup asking the user to confirm before deleting a subtopic. RISK: Low. */}
      <DeleteConfirmDialog
        open={pendingDeleteSubtopic !== null}
        onOpenChange={(next) => {
          if (!next) setPendingDeleteSubtopic(null);
        }}
        title="Delete subtopic?"
        description={
          pendingDeleteSubtopic
            ? `Remove “${pendingDeleteSubtopic.title}” from this week? This cannot be undone.`
            : "This action cannot be undone."
        }
        confirmLabel="Delete subtopic"
        onConfirm={() => {
          if (!pendingDeleteSubtopic) return;
          handleDeleteSubtopic(
            pendingDeleteSubtopic.rowKey,
            pendingDeleteSubtopic.subtopicId,
          );
        }}
      />
    </div>
  );
}
