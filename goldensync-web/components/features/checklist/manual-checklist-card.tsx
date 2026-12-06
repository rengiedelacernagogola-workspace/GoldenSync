"use client";

// WHAT: Personal tasks storage — not tied to plan week rows or grades.
// SCREEN: Bottom of Checklist Plan when subject.live.
// HOW: TanStack Query + optimistic mutations via useManualChecklist.

/**
 * ManualChecklistCard — user-added checklist items beside week ticks.
 * FLOW: add item · tick done · ⋯ toggles Edit/Delete (fade like notes).
 */

import { Check, MoreHorizontal, Pencil, Plus, Trash2, X } from "lucide-react";
import * as React from "react";

import { Button } from "@/components/core/button";
import { Card } from "@/components/core/card";
import { Input } from "@/components/core/input";
import { DeleteConfirmDialog } from "@/components/ui/alert-dialog";
import { FieldTooltip } from "@/components/ui/tooltip";
import { useManualChecklist } from "@/hooks/use-manual-checklist";
import { pushActivity } from "@/lib/activity/activity-log";
import type { ManualChecklistItem } from "@/lib/checklist/manual-items";
import { createManualChecklistSchema } from "@/lib/validation/manual-checklist";
import { FIELD_PLACEHOLDERS } from "@/lib/ui/field-placeholders";
import { cn } from "@/lib/utils";

export interface ManualChecklistCardProps {
  subjectId: string;
  subjectCode?: string;
  /** Past semester: show items, hide mutation controls. */
  readOnly?: boolean;
  className?: string;
}

/** Manual checklist with add + per-row ⋯ Edit/Delete. */
export function ManualChecklistCard({
  subjectId,
  subjectCode,
  readOnly = false,
  className,
}: ManualChecklistCardProps) {
  const { items, add, update, remove, isMutating } =
    useManualChecklist(subjectId);
  const [title, setTitle] = React.useState("");
  const [detail, setDetail] = React.useState("");
  const [dueDate, setDueDate] = React.useState("");
  const [openId, setOpenId] = React.useState<string | null>(null);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editTitle, setEditTitle] = React.useState("");
  const [editDetail, setEditDetail] = React.useState("");
  const [editDueDate, setEditDueDate] = React.useState("");
  const busy = isMutating;

  // WHAT: Add row — logs activity; skips UI update if API returns unchanged length.
  const [addError, setAddError] = React.useState<string | null>(null);

  async function handleAdd() {
    if (readOnly || busy || !title.trim()) return;
    // HOW: Same createManualChecklistSchema the server uses; the first message is shown above the list.
    const check = createManualChecklistSchema.safeParse({
      title,
      detail,
      dueDate: dueDate.trim() || null,
    });
    if (!check.success) {
      setAddError(check.error.issues[0]?.message ?? "Check the item.");
      return;
    }
    setAddError(null);
    const before = items.length;
    try {
      const next = await add({
        title,
        detail,
        dueDate: dueDate.trim() || null,
      });
      if (next.length === before) return;
      const savedTitle = title.trim();
      setTitle("");
      setDetail("");
      setDueDate("");
      void pushActivity({
        kind: "system",
        title: "Checklist item added",
        detail: `${savedTitle}${subjectCode ? ` (${subjectCode})` : ""}`,
        entity: "Subject",
        entityId: subjectId,
      });
    } catch {
      /* mutation rolled back / toast optional later */
    }
  }

  async function toggleDone(id: string, done: boolean) {
    if (readOnly) return;
    const item = items.find((i) => i.id === id);
    try {
      await update({ itemId: id, patch: { done } });
      if (done) {
        void pushActivity({
          kind: "system",
          title: "Topic finished",
          detail: `${item?.title ?? "Checklist item"}${subjectCode ? ` (${subjectCode})` : ""}`,
          entity: "Subject",
          entityId: subjectId,
        });
      }
    } catch {
      /* optimistic rollback via hook */
    }
  }

  function startEdit(item: ManualChecklistItem) {
    if (readOnly) return;
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditDetail(item.detail);
    setEditDueDate(item.dueDate ?? "");
    setOpenId(null);
  }

  async function saveEdit() {
    if (!editingId || !editTitle.trim()) return;
    try {
      await update({
        itemId: editingId,
        patch: {
          title: editTitle,
          detail: editDetail,
          dueDate: editDueDate.trim() || null,
        },
      });
      void pushActivity({
        kind: "system",
        title: "Checklist item updated",
        detail: editTitle.trim(),
        entity: "Subject",
        entityId: subjectId,
      });
      setEditingId(null);
    } catch {
      /* optimistic rollback via hook */
    }
  }

  function cancelEdit() {
    setEditingId(null);
  }

  // WHAT: Holds the checklist item waiting for delete confirmation. RISK: Low.
  const [pendingDelete, setPendingDelete] =
    React.useState<ManualChecklistItem | null>(null);

  async function handleDelete(id: string) {
    if (readOnly) return;
    const removed = items.find((i) => i.id === id);
    try {
      await remove(id);
      setOpenId(null);
      if (editingId === id) setEditingId(null);
      void pushActivity({
        kind: "system",
        title: "Checklist item deleted",
        detail: removed?.title ?? "Item removed",
        entity: "Subject",
        entityId: subjectId,
      });
    } catch {
      /* optimistic rollback via hook */
    }
  }

  const doneCount = items.filter((i) => i.done).length;

  return (
    <Card
      title="My checklist"
      hasHeader
      className={cn("w-full", className)}
    >
      <div className="flex w-full flex-col gap-space-4">
        <p className="text-ui text-text-muted">
          {readOnly
            ? "Personal tasks (view only for past semesters)."
            : "Add your own tasks and optional due dates. Separate from week ticks — never affects grades."}
          {items.length > 0 ? ` · ${doneCount}/${items.length} done` : ""}
        </p>

        {readOnly ? null : (
          <div className="flex w-full flex-col gap-space-2 sm:flex-row sm:items-end">
            <div className="flex min-w-0 flex-1 flex-col gap-space-2">
              <Input
                size="Compact"
                placeholder={FIELD_PLACEHOLDERS.checklistTitle}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                aria-label="Checklist item title"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void handleAdd();
                  }
                }}
              />
              <Input
                size="Compact"
                placeholder={FIELD_PLACEHOLDERS.checklistDetail}
                value={detail}
                onChange={(e) => setDetail(e.target.value)}
                aria-label="Checklist item detail"
              />
              <label className="flex flex-col gap-0.5">
                <span className="text-overline text-text-muted">
                  Due date (optional)
                </span>
                <FieldTooltip tip="Optional due date for this checklist item">
                  <input
                    type="date"
                    disabled={title.trim().length === 0}
                    title={
                      title.trim().length === 0
                        ? "Complete Task title first."
                        : undefined
                    }
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    aria-label="Due date"
                    placeholder={FIELD_PLACEHOLDERS.checklistDue}
                    className="h-9 w-full min-w-0 rounded-[12px] border border-[var(--glass-input-border)] bg-[var(--glass-input-bg)] px-space-3 text-caption font-medium text-white [color-scheme:dark] placeholder:text-white/60 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus disabled:cursor-not-allowed disabled:opacity-45"
                  />
                </FieldTooltip>
              </label>
            </div>
            <Button
              variant="Secondary"
              size="sm"
              disabled={busy || !title.trim()}
              onClick={() => void handleAdd()}
              className="min-h-11 shrink-0 sm:min-h-9"
            >
              <Plus className="size-3.5" aria-hidden />
              Add
            </Button>
          </div>
        )}

        {addError ? (
          <p role="alert" className="text-ui-sm text-status-error">
            {addError}
          </p>
        ) : null}

        <ul className="flex w-full flex-col gap-space-2" aria-label="Manual checklist">
          {items.length === 0 ? (
            <li className="rounded-md border border-border-subtle bg-bg-subtle px-space-3 py-space-4 text-ui text-text-muted">
              No personal tasks yet.
            </li>
          ) : (
            items.map((item) => {
              const open = openId === item.id;
              const editing = editingId === item.id;
              return (
                <li
                  key={item.id}
                  className={cn(
                    "flex w-full flex-col overflow-hidden rounded-md border border-border-subtle bg-bg-subtle",
                    item.done && "opacity-70",
                  )}
                >
                  {editing ? (
                    <div className="flex w-full flex-col gap-space-2 p-space-3">
                      <Input
                        size="Compact"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        aria-label="Edit title"
                        placeholder={FIELD_PLACEHOLDERS.checklistTitle}
                      />
                      <Input
                        size="Compact"
                        value={editDetail}
                        onChange={(e) => setEditDetail(e.target.value)}
                        aria-label="Edit detail"
                        placeholder={FIELD_PLACEHOLDERS.checklistDetail}
                      />
                      <label className="flex flex-col gap-0.5">
                        <span className="text-overline text-text-muted">
                          Due date
                        </span>
                        <FieldTooltip tip="Edit due date for this checklist item">
                          <input
                            type="date"
                            value={editDueDate}
                            onChange={(e) => setEditDueDate(e.target.value)}
                            aria-label="Edit due date"
                            placeholder={FIELD_PLACEHOLDERS.checklistDue}
                            className="h-9 w-full min-w-0 rounded-[12px] border border-[var(--glass-input-border)] bg-[var(--glass-input-bg)] px-space-3 text-caption font-medium text-white [color-scheme:dark] placeholder:text-white/60 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus"
                          />
                        </FieldTooltip>
                      </label>
                      <div className="flex gap-space-2">
                        <Button
                          variant="Primary"
                          size="sm"
                          onClick={() => void saveEdit()}
                        >
                          Save
                        </Button>
                        <Button
                          variant="Ghost"
                          size="sm"
                          onClick={cancelEdit}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex w-full items-start gap-space-2 p-space-3">
                      <button
                        type="button"
                        disabled={readOnly}
                        aria-label={
                          item.done ? "Mark not done" : "Mark done"
                        }
                        aria-pressed={item.done}
                        className={cn(
                          "mt-0.5 flex size-11 shrink-0 items-center justify-center rounded-sm border outline-none sm:size-8",
                          item.done
                            ? "border-accent-primary bg-accent-primary text-white"
                            : "border-border-default bg-bg-base text-transparent",
                          readOnly && "pointer-events-none opacity-60",
                        )}
                        onClick={() => void toggleDone(item.id, !item.done)}
                      >
                        <Check className="size-4 sm:size-3.5" aria-hidden />
                      </button>
                      <div className="min-w-0 flex-1">
                        <p
                          className={cn(
                            "text-ui font-semibold text-text-primary",
                            item.done && "line-through",
                          )}
                        >
                          {item.title}
                        </p>
                        {item.detail ? (
                          <p className="text-ui-sm text-text-muted">
                            {item.detail}
                          </p>
                        ) : null}
                        {item.dueDate ? (
                          <p className="mt-0.5 text-ui-sm text-text-secondary">
                            Due {item.dueDate}
                          </p>
                        ) : null}
                      </div>
                      {readOnly ? null : (
                        <div className="relative flex h-11 items-center sm:h-9">
                          {/* HOW: ⋯ expands Edit/Delete with fade — empty div reserved for layout. */}
                          <div
                            className={cn(
                              "absolute right-8 flex items-center gap-space-1 transition-[opacity,transform] duration-300 ease-out",
                              open
                                ? "pointer-events-none scale-95 opacity-0"
                                : "scale-100 opacity-100",
                            )}
                            aria-hidden={open}
                          />
                          <div
                            className={cn(
                              "absolute right-8 flex items-center gap-0.5 transition-[opacity,transform] duration-300 ease-out",
                              open
                                ? "scale-100 opacity-100"
                                : "pointer-events-none scale-95 opacity-0",
                            )}
                            aria-hidden={!open}
                          >
                            <button
                              type="button"
                              tabIndex={open ? 0 : -1}
                              aria-label="Edit item"
                              className="flex size-11 items-center justify-center rounded-sm text-text-muted outline-none hover:bg-bg-muted hover:text-text-primary focus-visible:border focus-visible:border-border-focus sm:size-9"
                              onClick={() => startEdit(item)}
                            >
                              <Pencil className="size-3.5" aria-hidden />
                            </button>
                            <button
                              type="button"
                              tabIndex={open ? 0 : -1}
                              aria-label="Delete item"
                              className="flex size-11 items-center justify-center rounded-sm text-text-muted outline-none hover:bg-bg-muted hover:text-status-error focus-visible:border focus-visible:border-border-focus sm:size-9"
                              onClick={() => setPendingDelete(item)}
                            >
                              <Trash2 className="size-3.5 text-status-error" aria-hidden />
                            </button>
                          </div>
                          <button
                            type="button"
                            aria-label={open ? "Close actions" : "More actions"}
                            aria-expanded={open}
                            className="relative z-10 flex size-11 items-center justify-center rounded-sm text-text-muted outline-none hover:bg-bg-muted hover:text-text-primary focus-visible:border focus-visible:border-border-focus sm:size-9"
                            onClick={() =>
                              setOpenId((cur) =>
                                cur === item.id ? null : item.id,
                              )
                            }
                          >
                            {open ? (
                              <X className="size-3.5" aria-hidden />
                            ) : (
                              <MoreHorizontal
                                className="size-3.5"
                                aria-hidden
                              />
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </li>
              );
            })
          )}
        </ul>
      </div>
      {/* WHAT: Floating glass popup asking the user to confirm before deleting a checklist item. RISK: Medium. */}
      <DeleteConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(next) => {
          if (!next) setPendingDelete(null);
        }}
        title="Delete checklist item?"
        description={
          pendingDelete
            ? `Remove “${pendingDelete.title}” from your checklist? This cannot be undone.`
            : "This action cannot be undone."
        }
        confirmLabel="Delete item"
        onConfirm={async () => {
          if (!pendingDelete) return;
          await handleDelete(pendingDelete.id);
        }}
      />
    </Card>
  );
}
