"use client";

// WHAT: Pick active semester or create a new one from the top bar.
// SCREEN: Semester label in AppShell; empty dashboard can open create via event.
// HOW: Dropdown list + portal-mounted SemesterCreatePanel.

/**
 * SemesterSwitcher — list + select past/current semesters;
 * New semester opens an anchored create panel under the trigger.
 */

import { Archive, Check, Plus } from "lucide-react";
import * as React from "react";
import { createPortal } from "react-dom";

import { Button } from "@/components/core/button";
import { SemesterPicker } from "@/components/core/semester-picker";
import { SemesterCreatePanel } from "@/components/features/semester/semester-dialog";
import { DeleteConfirmDialog } from "@/components/ui/alert-dialog";
import { toast } from "@/components/ui/toast";
import { getActiveSemester, useLiveData } from "@/hooks/use-live-data";
import { ApiClientError } from "@/lib/api/client";
import { deleteSemester } from "@/lib/api/semesters";
import { pushActivity } from "@/lib/activity/activity-log";
import { clearCalculatorScoresForSubjects } from "@/lib/domain/calculator-scores-storage";
import {
  clearActiveSemesterStorage,
  formatSemesterDisplayLabel,
  isSemesterPast,
} from "@/lib/domain/semester-year";
import { cn } from "@/lib/utils";

/** Empty-state / CTA → open New semester on the shell switcher. */
export const OPEN_SEMESTER_CREATE_EVENT = "gs:open-semester-create";

// WHAT: Lets other screens open "New semester" without touching this component.
// HOW: Custom browser event listened to in useEffect below.
export function openSemesterCreateDialog() {
  window.dispatchEvent(new Event(OPEN_SEMESTER_CREATE_EVENT));
}

export interface SemesterSwitcherProps {
  className?: string;
  triggerClassName?: string;
  /** Open the create dialog from outside (e.g. empty state). */
  createOpen?: boolean;
  onCreateOpenChange?: (open: boolean) => void;
  onActivity?: () => void;
  /** When false, do not mount create panel (use a sibling that manages it). */
  manageDialog?: boolean;
  /** List opens below (default) or above the trigger. */
  listPlacement?: "bottom" | "top";
}

type PanelPos = { top: number; left: number; width: number };

export function SemesterSwitcher({
  className,
  triggerClassName,
  createOpen: createOpenProp,
  onCreateOpenChange,
  onActivity,
  manageDialog = true,
  listPlacement = "bottom",
}: SemesterSwitcherProps) {
  const live = useLiveData();
  const [listOpen, setListOpen] = React.useState(false);
  const [internalCreateOpen, setInternalCreateOpen] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [createPos, setCreatePos] = React.useState<PanelPos | null>(null);
  const [listPos, setListPos] = React.useState<PanelPos | null>(null);
  const [mounted, setMounted] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);

  const createOpen = createOpenProp ?? internalCreateOpen;
  function setCreateOpen(open: boolean) {
    if (onCreateOpenChange) onCreateOpenChange(open);
    else setInternalCreateOpen(open);
  }

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    if (createOpenProp !== undefined) return;
    function onOpen() {
      setInternalCreateOpen(true);
    }
    window.addEventListener(OPEN_SEMESTER_CREATE_EVENT, onOpen);
    return () =>
      window.removeEventListener(OPEN_SEMESTER_CREATE_EVENT, onOpen);
  }, [createOpenProp]);

  const active = getActiveSemester(live);
  const label = active
    ? formatSemesterDisplayLabel(active.label, active.yearLevel)
    : "No semester";

  /* Create open → dismiss list. */
  React.useEffect(() => {
    if (createOpen) setListOpen(false);
  }, [createOpen]);

  /** Measure trigger for fixed panels (avoids TopBar blur/overflow clip). */
  const measureTrigger = React.useCallback(
    (kind: "create" | "list") => {
      const el = rootRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const gap = 8;
      if (kind === "create") {
        const width = Math.min(
          360,
          Math.max(rect.width, 280),
          window.innerWidth - 16,
        );
        let left = rect.right - width;
        left = Math.max(8, Math.min(left, window.innerWidth - width - 8));
        let top = rect.bottom + gap;
        const maxH = Math.min(window.innerHeight * 0.7, 560);
        if (top + maxH > window.innerHeight - 8 && rect.top > maxH + gap) {
          top = rect.top - gap - Math.min(maxH, rect.top - 8);
        }
        setCreatePos({ top, left, width });
        return;
      }
      const width = Math.min(320, window.innerWidth - 16);
      let left = rect.right - width;
      left = Math.max(8, Math.min(left, window.innerWidth - width - 8));
      const listH = Math.min(320, window.innerHeight * 0.5);
      let top = rect.bottom + gap;
      if (
        listPlacement === "top" ||
        (top + listH > window.innerHeight - 8 && rect.top > listH + gap)
      ) {
        top = Math.max(8, rect.top - gap - listH);
      }
      setListPos({ top, left, width });
    },
    [listPlacement],
  );

  React.useEffect(() => {
    if (!createOpen) {
      setCreatePos(null);
      return;
    }
    const update = () => measureTrigger("create");
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [createOpen, measureTrigger]);

  React.useEffect(() => {
    if (!listOpen || createOpen) {
      setListPos(null);
      return;
    }
    const update = () => measureTrigger("list");
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [listOpen, createOpen, measureTrigger]);

  React.useEffect(() => {
    if (!listOpen && !createOpen) return;
    function onDoc(e: MouseEvent) {
      const target = e.target as Node;
      if (rootRef.current?.contains(target)) return;
      const createPanelEl = document.querySelector(
        '[data-slot="gs-semester-create-panel"]',
      );
      if (createPanelEl?.contains(target)) return;
      const listEl = document.querySelector(
        '[data-slot="gs-semester-list"]',
      );
      if (listEl?.contains(target)) return;
      /* WHAT: Year-level Select portals outside the create panel — ignore those clicks. RISK: Low */
      const el = e.target instanceof Element ? e.target : null;
      if (
        el?.closest(
          '[data-slot="select-content"], [data-slot="select-trigger"], [role="listbox"]',
        )
      ) {
        return;
      }
      setListOpen(false);
      setCreateOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setListOpen(false);
        setCreateOpen(false);
      }
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
    // setCreateOpen is stable enough via props; omit to avoid re-bind loops
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional
  }, [listOpen, createOpen]);

  async function handleSelect(id: string) {
    setError(null);
    const chosen = live.semesters.find((s) => s.id === id);
    await live.selectSemester(id);
    setListOpen(false);
    /* WHAT: Confirm active semester switch with a floating glass toast. RISK: Low */
    if (chosen) {
      toast.add({
        title: "Semester switched",
        description: chosen.label,
        type: "info",
      });
    }
  }

  const [pendingDelete, setPendingDelete] = React.useState<{
    id: string;
    label: string;
  } | null>(null);

  // WHAT: Soft-archives semester into Account → Recently deleted (view-only).
  // HOW: Clears local calculator scores / active-semester key, then DELETE soft-archive API.
  // RISK: Medium — semester leaves the active picker until purge window (view-only in Account).
  async function handleArchive(id: string, semesterLabel: string) {
    setDeletingId(id);
    setError(null);
    const wasActive = live.activeSemesterId === id;
    const subjectIdsForScores = wasActive
      ? live.subjects.map((s) => s.id)
      : [];
    const userId = live.me?.id ?? null;
    try {
      await deleteSemester(id);
      if (subjectIdsForScores.length > 0) {
        clearCalculatorScoresForSubjects(subjectIdsForScores);
      }
      if (userId && (wasActive || live.semesters.length <= 1)) {
        clearActiveSemesterStorage(userId);
      }
      void pushActivity({
        kind: "semester",
        title: "Semester archived",
        detail: semesterLabel,
      });
      onActivity?.();
      live.refresh();
      setListOpen(false);
      setPendingDelete(null);
      toast.add({
        title: "Semester archived",
        description: `${semesterLabel} is in Account → Recently deleted (view-only).`,
        type: "success",
      });
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : "Could not archive semester.";
      setError(message);
      throw err instanceof Error ? err : new Error(message);
    } finally {
      setDeletingId(null);
    }
  }

  const listPanel =
    listOpen && !createOpen && listPos && mounted
      ? createPortal(
          <div
            data-slot="gs-semester-list"
            role="listbox"
            aria-label="Semesters"
            style={{
              position: "fixed",
              top: listPos.top,
              left: listPos.left,
              width: listPos.width,
              zIndex: 80,
            }}
            className={cn(
              "gs-glass gs-glass-overlay flex w-full flex-col overflow-hidden",
              "rounded-[18px] ring-1 ring-white/15",
              "bg-[color-mix(in_srgb,var(--bg-overlay)_78%,transparent)] ![backdrop-filter:blur(18px)_saturate(140%)] ![-webkit-backdrop-filter:blur(18px)_saturate(140%)] !shadow-none",
            )}
          >
            <ul className="gs-choice-wheel gs-choice-wheel-list w-full rounded-none border-0 !shadow-none">
              {live.semesters.map((s) => {
                const past = isSemesterPast(s.endDate);
                const selected = s.id === live.activeSemesterId;
                const display = formatSemesterDisplayLabel(
                  s.label,
                  s.yearLevel,
                );
                return (
                  <li
                    key={s.id}
                    className="gs-choice-row flex min-h-9 items-center gap-1 rounded-[12px] pl-2 pr-1.5"
                    data-selected={selected ? "true" : undefined}
                  >
                    <button
                      type="button"
                      role="option"
                      aria-selected={selected}
                      className="flex min-w-0 flex-1 items-center justify-center gap-space-2 px-2 py-space-2 text-center"
                      onClick={() => void handleSelect(s.id)}
                    >
                      <span className="min-w-0 truncate text-body-sm font-medium text-text-primary">
                        {display}
                      </span>
                      {past ? (
                        <span className="shrink-0 rounded-full border border-border-default px-space-2 py-0.5 text-[10px] text-text-secondary">
                          Past
                        </span>
                      ) : null}
                    </button>
                    {/* WHAT: Check + Archive sit in one row — never overlap. */}
                    <div className="flex shrink-0 items-center gap-1">
                      <span
                        className="flex size-4 items-center justify-center"
                        aria-hidden={!selected}
                      >
                        {selected ? (
                          <Check
                            className="size-4 text-status-success"
                            strokeWidth={3}
                            aria-hidden
                          />
                        ) : null}
                      </span>
                      <button
                        type="button"
                        aria-label={`Archive ${display}`}
                        disabled={deletingId === s.id}
                        className="flex size-8 items-center justify-center rounded-[10px] text-text-muted hover:bg-white/10 hover:text-text-primary disabled:opacity-40"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPendingDelete({ id: s.id, label: display });
                        }}
                      >
                        <Archive className="size-3.5" aria-hidden />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
            {error ? (
              <p className="border-t border-border-default px-space-3 py-space-2 text-[11px] text-status-error">
                {error}
              </p>
            ) : null}
            <div className="border-t border-border-default p-space-2">
              <Button
                variant="Secondary"
                size="sm"
                className="w-full justify-center"
                onClick={() => {
                  setListOpen(false);
                  setCreateOpen(true);
                }}
              >
                <Plus className="size-3.5" aria-hidden />
                New semester…
              </Button>
            </div>
          </div>,
          document.body,
        )
      : null;

  const createPanel =
    manageDialog && createOpen && createPos && mounted
      ? createPortal(
          <div
            style={{
              position: "fixed",
              top: createPos.top,
              left: createPos.left,
              width: createPos.width,
              zIndex: 80,
            }}
          >
            <SemesterCreatePanel
              open
              className="w-full max-w-none"
              onClose={() => setCreateOpen(false)}
              onCreated={(created) => {
                onActivity?.();
                setCreateOpen(false);
                /* WHAT: Confirm new semester creation with a floating glass toast. RISK: Low */
                toast.add({
                  title: "Semester created",
                  description: created.label ?? "Your new semester is ready.",
                  type: "success",
                });
                if (created.id) {
                  live.refresh(created.id);
                } else {
                  live.refresh();
                }
              }}
            />
          </div>,
          document.body,
        )
      : null;

  return (
    <div
      ref={rootRef}
      data-slot="gs-semester-switcher"
      className={cn("relative", className)}
    >
      <SemesterPicker
        label={label}
        open={listOpen || createOpen}
        onClick={() => {
          if (createOpen) {
            setCreateOpen(false);
            return;
          }
          if (live.semesters.length === 0) {
            setCreateOpen(true);
            return;
          }
          setListOpen((o) => !o);
        }}
        className={triggerClassName}
      />

      {listPanel}
      {createPanel}
      <DeleteConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(next) => {
          if (!next) setPendingDelete(null);
        }}
        title="Archive semester?"
        description={
          pendingDelete
            ? `Archive semester “${pendingDelete.label}”? It moves to Account → Recently deleted as view-only (semester and year level). You cannot restore or delete it from there.`
            : "This action cannot be undone."
        }
        confirmLabel="Archive"
        busyLabel="Archiving…"
        busy={pendingDelete !== null && deletingId === pendingDelete.id}
        onConfirm={async () => {
          if (!pendingDelete) return;
          await handleArchive(pendingDelete.id, pendingDelete.label);
        }}
      />
    </div>
  );
}
