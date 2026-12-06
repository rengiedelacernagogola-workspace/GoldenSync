"use client";

/**
 * WHAT: My Schedule day tabs, heading, class cards, empty state, live status.
 * HOW: Tabs Mon–Sun with counts; today default; cards sorted by start; status every minute.
 * SCREEN: Full-width main column on /my-schedule — phone through wide desktop.
 * EDIT: Status colors via status-* tokens; subject color via resolveScheduleColor.
 * KEEP: Duration/status computed — never stored. RISK: Medium
 */

import { Check, ChevronDown, Eye, Pencil, Plus, Trash2 } from "lucide-react";
import * as React from "react";
import { createPortal } from "react-dom";

import { Button } from "@/components/core/button";
import { EmptyState } from "@/components/core/empty-state";
import { Menu } from "@/components/core/menu";
import { PageLoader } from "@/components/ui/peg-top-loader";
import { DeleteConfirmDialog } from "@/components/ui/alert-dialog";
import { normalizeCourseCode } from "@/lib/domain/course-code";
import {
  SCHEDULE_DAY_FULL,
  SCHEDULE_DAY_LABELS,
  classStatusForNow,
  dateLabelForDayOfWeek,
  dayOfWeekFromDate,
  formatDuration,
  formatNextIn,
  formatScheduleTime12h,
  nowMinutesInZone,
  pickNextClassId,
  scheduleModeLabel,
  type ScheduleDayOfWeek,
} from "@/lib/domain/schedule";
import { resolveScheduleColor } from "@/lib/domain/schedule-subject-color";
import { limits } from "@/lib/config/limits";
import type { ScheduleClassDto } from "@/lib/api/schedule";
import { cn } from "@/lib/utils";

/** WHAT: Instructor + ongoing topic from a matched live Subject (by course code). */
export type ScheduleCourseEnrichment = {
  instructorLabel: string;
  latestTopic: string;
};

export interface SchedulePanelProps {
  classes: ScheduleClassDto[];
  loading?: boolean;
  /** When set, keep showing rows (if any) and offer Retry. */
  loadError?: string | null;
  onRetry?: () => void;
  onAdd: () => void;
  onEdit: (row: ScheduleClassDto) => void;
  onDelete: (row: ScheduleClassDto) => void;
  /** Keyed by normalized course code. */
  enrichmentByCourseNorm?: Record<string, ScheduleCourseEnrichment>;
}

const DAYS = [1, 2, 3, 4, 5, 6, 7] as ScheduleDayOfWeek[];

/** Short single-letter labels for narrow phones. */
const DAY_LETTER: Record<ScheduleDayOfWeek, string> = {
  1: "M",
  2: "T",
  3: "W",
  4: "T",
  5: "F",
  6: "S",
  7: "S",
};

export function SchedulePanel({
  classes,
  loading = false,
  loadError = null,
  onRetry,
  onAdd,
  onEdit,
  onDelete,
  enrichmentByCourseNorm = {},
}: SchedulePanelProps) {
  const todayDow = dayOfWeekFromDate(new Date(), limits.TIME_ZONE);
  const [selectedDay, setSelectedDay] =
    React.useState<ScheduleDayOfWeek>(todayDow);
  const [nowMinutes, setNowMinutes] = React.useState(() =>
    nowMinutesInZone(new Date(), limits.TIME_ZONE),
  );
  /** WHAT: Subject filter — empty = all; otherwise normalized course code. */
  const [filterCourseCode, setFilterCourseCode] = React.useState("");
  const [filterOpen, setFilterOpen] = React.useState(false);
  /** WHAT: Which card’s Eye is open → Edit/Delete icons. */
  const [revealedId, setRevealedId] = React.useState<string | null>(null);
  // WHAT: Holds the schedule class waiting for delete confirmation in the floating glass AlertDialog. RISK: Low.
  const [pendingDelete, setPendingDelete] =
    React.useState<ScheduleClassDto | null>(null);
  const actionsRootRef = React.useRef<HTMLDivElement | null>(null);
  const filterRootRef = React.useRef<HTMLDivElement | null>(null);
  const filterMenuRef = React.useRef<HTMLDivElement | null>(null);
  const [filterMenuPos, setFilterMenuPos] = React.useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);
  const [filterMounted, setFilterMounted] = React.useState(false);

  React.useEffect(() => {
    setFilterMounted(true);
  }, []);

  const placeFilterMenu = React.useCallback(() => {
    const el = filterRootRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setFilterMenuPos({
      top: r.bottom + 6,
      left: r.left,
      width: Math.max(r.width, 152),
    });
  }, []);

  React.useEffect(() => {
    if (!filterOpen) {
      setFilterMenuPos(null);
      return;
    }
    placeFilterMenu();
    function onReposition() {
      placeFilterMenu();
    }
    window.addEventListener("resize", onReposition);
    window.addEventListener("scroll", onReposition, true);
    return () => {
      window.removeEventListener("resize", onReposition);
      window.removeEventListener("scroll", onReposition, true);
    };
  }, [filterOpen, placeFilterMenu]);

  React.useEffect(() => {
    setSelectedDay(todayDow);
  }, [todayDow]);

  // WHAT: Refresh “now” at least every minute for Ongoing / Next status.
  React.useEffect(() => {
    const tick = () =>
      setNowMinutes(nowMinutesInZone(new Date(), limits.TIME_ZONE));
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);

  // WHAT: Click outside or Escape collapses Eye reveal + subject filter menu.
  React.useEffect(() => {
    if (!revealedId && !filterOpen) return;
    function onDoc(e: MouseEvent) {
      const t = e.target as Node;
      if (
        revealedId &&
        actionsRootRef.current &&
        !actionsRootRef.current.contains(t)
      ) {
        setRevealedId(null);
      }
      if (
        filterOpen &&
        filterRootRef.current &&
        !filterRootRef.current.contains(t) &&
        filterMenuRef.current &&
        !filterMenuRef.current.contains(t)
      ) {
        setFilterOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      setRevealedId(null);
      setFilterOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [revealedId, filterOpen]);

  // WHAT: Unique course codes for the filter menu (code only in UI).
  const subjectOptions = React.useMemo(() => {
    const map = new Map<string, { norm: string; code: string }>();
    for (const row of classes) {
      const norm = normalizeCourseCode(row.courseCode);
      if (!norm || map.has(norm)) continue;
      map.set(norm, {
        norm,
        code: row.courseCode.trim() || norm,
      });
    }
    return [...map.values()].sort((a, b) => a.code.localeCompare(b.code));
  }, [classes]);

  // Drop stale filter if that subject was deleted.
  React.useEffect(() => {
    if (!filterCourseCode) return;
    if (!subjectOptions.some((o) => o.norm === filterCourseCode)) {
      setFilterCourseCode("");
    }
  }, [filterCourseCode, subjectOptions]);

  const filteredClasses = React.useMemo(() => {
    if (!filterCourseCode) return classes;
    return classes.filter(
      (c) => normalizeCourseCode(c.courseCode) === filterCourseCode,
    );
  }, [classes, filterCourseCode]);

  const counts = React.useMemo(() => {
    const map: Record<number, number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
      6: 0,
      7: 0,
    };
    for (const row of filteredClasses) {
      map[row.dayOfWeek] = (map[row.dayOfWeek] ?? 0) + 1;
    }
    return map;
  }, [filteredClasses]);

  const dayClasses = React.useMemo(() => {
    return filteredClasses
      .filter((c) => c.dayOfWeek === selectedDay)
      .slice()
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [filteredClasses, selectedDay]);

  const isToday = selectedDay === todayDow;
  const nextId = isToday ? pickNextClassId(dayClasses, nowMinutes) : null;

  const headingDate = dateLabelForDayOfWeek(
    selectedDay,
    new Date(),
    limits.TIME_ZONE,
  );

  const filterLabel =
    subjectOptions.find((o) => o.norm === filterCourseCode)?.code ?? null;

  if (loading) {
    return <PageLoader label="Loading schedule…" />;
  }

  return (
    <div
      data-slot="gs-schedule-panel"
      className="flex min-h-0 w-full min-w-0 flex-1 flex-col gap-space-4 sm:gap-space-6"
    >
      {/* WHAT: Floating tinted glass header — stacks on phone; filter + Add Class on the right. RISK: Low */}
      <div className="gs-glass flex w-full min-w-0 shrink-0 flex-col gap-space-3 rounded-[24px] p-space-4 sm:flex-row sm:items-center sm:justify-between sm:p-space-6">
        <div className="flex min-w-0 flex-1 flex-col gap-space-1">
          <h1 className="text-heading-md text-text-primary lg:text-heading-lg">
            My Schedule
          </h1>
          <p className="max-w-2xl text-body-sm text-text-secondary">
            Classes you add stay on your account across devices.
          </p>
        </div>
        <div className="flex w-full min-w-0 shrink-0 flex-col gap-space-2 sm:w-auto sm:flex-row sm:items-center">
          {/* SCREEN: Course-code filter beside Add Class — polished floating menu. */}
          <div ref={filterRootRef} className="relative w-full sm:w-36">
            <button
              type="button"
              aria-label="Filter by subject"
              aria-haspopup="listbox"
              aria-expanded={filterOpen}
              onClick={() => setFilterOpen((o) => !o)}
              className={cn(
                "flex h-10 w-full items-center gap-space-2 rounded-[14px] border px-space-3 text-left sm:h-9",
                "border-[var(--glass-input-border)] bg-[var(--glass-input-bg)] text-sm font-medium text-white",
                "outline-none",
                "hover:border-white/40 hover:bg-[var(--glass-input-bg-hover)]",
                "focus-visible:border-border-focus focus-visible:shadow-[0_0_0_3px_var(--focus-ring-glow)]",
                filterOpen && "border-border-focus",
              )}
            >
              {filterCourseCode ? (
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor: resolveScheduleColor(
                      classes.find(
                        (c) =>
                          normalizeCourseCode(c.courseCode) ===
                          filterCourseCode,
                      )?.colorKey,
                      filterLabel ?? filterCourseCode,
                    ).swatchCss,
                  }}
                  aria-hidden
                />
              ) : null}
              <span className="min-w-0 flex-1 truncate font-mono tabular-nums">
                {filterLabel ?? "All subjects"}
              </span>
              <ChevronDown
                className={cn(
                  "size-3.5 shrink-0 text-text-muted transition-transform duration-150",
                  filterOpen && "rotate-180",
                )}
                aria-hidden
              />
            </button>
            {filterOpen &&
            filterMounted &&
            filterMenuPos
              ? createPortal(
                  <div
                    ref={filterMenuRef}
                    className="fixed z-[200]"
                    style={{
                      top: filterMenuPos.top,
                      left: filterMenuPos.left,
                      width: filterMenuPos.width,
                    }}
                  >
                    <Menu
                      role="listbox"
                      variant="filter"
                      aria-label="Filter by course code"
                      className="w-full min-w-[9.5rem]"
                    >
                      <button
                        type="button"
                        role="option"
                        aria-selected={!filterCourseCode}
                        data-selected={!filterCourseCode ? "true" : undefined}
                        className={cn(
                          "gs-choice-row relative flex w-full items-center justify-center gap-space-2 rounded-[12px] px-8 py-space-2 text-center text-ui",
                          !filterCourseCode
                            ? "font-semibold text-text-primary"
                            : "text-text-secondary/85",
                        )}
                        onClick={() => {
                          setFilterCourseCode("");
                          setFilterOpen(false);
                        }}
                      >
                        All subjects
                        {!filterCourseCode ? (
                          <Check
                            aria-hidden
                            className="pointer-events-none absolute right-2 size-4 text-status-success"
                            strokeWidth={3}
                          />
                        ) : null}
                      </button>
                      {subjectOptions.map((o) => {
                        const match = classes.find(
                          (c) =>
                            normalizeCourseCode(c.courseCode) === o.norm,
                        );
                        const color = resolveScheduleColor(
                          match?.colorKey,
                          o.code,
                        );
                        const selected = filterCourseCode === o.norm;
                        return (
                          <button
                            key={o.norm}
                            type="button"
                            role="option"
                            aria-selected={selected}
                            data-selected={selected ? "true" : undefined}
                            className={cn(
                              "gs-choice-row relative flex w-full items-center justify-center gap-space-2 rounded-[12px] px-8 py-space-2 text-center",
                              selected
                                ? "font-semibold text-text-primary"
                                : "text-text-secondary/85",
                            )}
                            onClick={() => {
                              setFilterCourseCode(o.norm);
                              setFilterOpen(false);
                            }}
                          >
                            <span
                              className="size-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: color.swatchCss }}
                              aria-hidden
                            />
                            <span className="min-w-0 truncate font-mono text-ui tabular-nums">
                              {o.code}
                            </span>
                            {selected ? (
                              <Check
                                aria-hidden
                                className="pointer-events-none absolute right-2 size-4 text-status-success"
                                strokeWidth={3}
                              />
                            ) : null}
                          </button>
                        );
                      })}
                    </Menu>
                  </div>,
                  document.body,
                )
              : null}
          </div>
          <Button
            variant="Primary"
            size="md"
            onClick={onAdd}
            className="w-full shrink-0 sm:w-auto"
          >
            <Plus className="size-4" aria-hidden />
            Add Class
          </Button>
        </div>
      </div>

      {/* WHAT: 7 equal day tabs across full width; taller hit targets on large screens. */}
      <div
        role="tablist"
        aria-label="Days of the week"
        className="grid w-full min-w-0 shrink-0 grid-cols-7 gap-1 sm:gap-space-2 lg:gap-space-3"
      >
        {DAYS.map((d) => {
          const selected = d === selectedDay;
          const isTod = d === todayDow;
          return (
            <button
              key={d}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-label={`${SCHEDULE_DAY_FULL[d]}${isTod ? " (today)" : ""}, ${counts[d]} classes`}
              onClick={() => setSelectedDay(d)}
              className={cn(
                "flex min-w-0 flex-col items-center justify-center rounded-md border px-0.5 py-space-2 text-center transition-colors sm:py-space-3 lg:py-space-4",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
                selected
                  ? "gs-glass gs-float-btn border-brand-gold text-white"
                  : "gs-glass gs-float-btn text-white/85 hover:text-white",
                isTod && !selected && "border-accent-primary/40",
              )}
            >
              <span className="text-[10px] font-semibold leading-tight tracking-tight sm:hidden">
                {DAY_LETTER[d]}
              </span>
              <span className="hidden text-caption font-semibold sm:inline lg:text-body-sm">
                {SCHEDULE_DAY_LABELS[d]}
              </span>
              {isTod ? (
                <span className="mt-0.5 size-1 rounded-full bg-accent-primary sm:mt-1" />
              ) : (
                <span className="mt-0.5 size-1 sm:mt-1" aria-hidden />
              )}
              <span className="text-[10px] leading-none text-text-muted tabular-nums sm:text-caption">
                {counts[d]}
              </span>
            </button>
          );
        })}
      </div>

      {/* WHAT: Floating tinted glass summary bar for the selected day. RISK: Low */}
      <div className="gs-glass flex w-full min-w-0 shrink-0 flex-col gap-space-1 rounded-[24px] p-space-4 sm:p-space-6">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-space-2 gap-y-1">
          <h2 className="text-heading-sm text-text-primary lg:text-heading-md">
            {SCHEDULE_DAY_FULL[selectedDay]}
          </h2>
          {isToday ? (
            <span className="text-caption font-medium text-accent-primary">
              Today
            </span>
          ) : null}
        </div>
        <p className="break-words text-body-sm text-text-secondary">
          <span className="hidden sm:inline">{headingDate} · </span>
          {dayClasses.length}{" "}
          {dayClasses.length === 1 ? "class" : "classes"}
          {filterLabel ? (
            <span className="text-text-muted"> · {filterLabel}</span>
          ) : null}
        </p>
      </div>

      {loadError ? (
        <div
          className="flex w-full flex-wrap items-center justify-between gap-space-2 rounded-md border border-status-error/40 bg-tint-error-bg px-space-3 py-space-2"
          role="alert"
        >
          <p className="text-ui text-status-error">{loadError}</p>
          {onRetry ? (
            <Button variant="Secondary" size="sm" onClick={onRetry}>
              Retry
            </Button>
          ) : null}
        </div>
      ) : null}

      {dayClasses.length === 0 && !loadError ? (
        <EmptyState
          className="gs-glass flex min-h-[min(50dvh,28rem)] flex-1 justify-center rounded-[24px] p-space-4 sm:p-space-6"
          title={
            filterLabel
              ? `No classes for ${filterLabel} on ${SCHEDULE_DAY_FULL[selectedDay]}`
              : `No classes on ${SCHEDULE_DAY_FULL[selectedDay]}`
          }
          body={
            filterLabel
              ? "Try another day, or clear the subject filter."
              : "Add a class to build your weekly timetable."
          }
          actionLabel={filterLabel ? undefined : "Add Class"}
          hasAction={!filterLabel}
          onAction={filterLabel ? undefined : onAdd}
        />
      ) : dayClasses.length === 0 ? (
        <p className="text-ui text-text-muted">
          {loading ? "Loading…" : "No classes to show for this day."}
        </p>
      ) : (
        <ul className="flex w-full min-w-0 flex-1 flex-col gap-space-3">
          {dayClasses.map((row) => {
            const duration = formatDuration(row.startTime, row.endTime);
            let statusLabel: string | null = null;
            let statusTone: "ongoing" | "next" | "neutral" = "neutral";
            const subjectColor = resolveScheduleColor(
              row.colorKey,
              row.courseCode,
            );
            const open = revealedId === row.id;

            if (isToday) {
              const st = classStatusForNow(
                row.startTime,
                row.endTime,
                nowMinutes,
              );
              if (st.kind === "ongoing") {
                statusLabel = "Ongoing";
                statusTone = "ongoing";
              } else if (st.kind === "next" && row.id === nextId) {
                statusLabel = formatNextIn(st.minutesUntil);
                statusTone = "next";
              } else if (st.kind === "finished") {
                statusLabel = "Finished";
              } else {
                statusLabel = "Later";
              }
            }

            const enrich =
              enrichmentByCourseNorm[normalizeCourseCode(row.courseCode)];
            const instructor =
              (enrich?.instructorLabel ?? "").trim() || "—";
            const ongoingTopic = (enrich?.latestTopic ?? "").trim() || "—";
            const start12 = formatScheduleTime12h(row.startTime);
            const end12 = formatScheduleTime12h(row.endTime);

            return (
              <li
                key={row.id}
                className="gs-glass flex w-full min-w-0 flex-col gap-space-3 rounded-[24px] border-l-4 p-space-4 sm:flex-row sm:items-center sm:justify-between sm:gap-space-3 sm:p-space-6"
                style={{ borderLeftColor: subjectColor.swatchCss }}
              >
                <div className="flex min-w-0 flex-1 flex-col gap-space-1.5">
                  {/* SCREEN: 12h time + status chip. */}
                  <div className="flex min-w-0 flex-wrap items-center gap-x-space-2 gap-y-1">
                    <p className="text-body-sm font-medium tabular-nums text-text-primary">
                      {start12} – {end12}
                      {duration ? (
                        <span className="text-text-muted"> · {duration}</span>
                      ) : null}
                    </p>
                    {statusLabel ? (
                      <span
                        className={cn(
                          "rounded-sm px-space-1 text-caption font-medium",
                          statusTone === "ongoing" &&
                            "bg-tint-success-bg text-status-success",
                          statusTone === "next" &&
                            "bg-tint-warning-bg text-status-warning",
                          statusTone === "neutral" && "text-text-muted",
                        )}
                      >
                        {statusLabel}
                      </span>
                    ) : null}
                  </div>
                  <p className="min-w-0 break-words text-heading-sm text-text-primary">
                    <span className="font-semibold">{row.courseCode}</span>
                    <span className="font-normal text-text-secondary">
                      {" "}
                      — {row.courseTitle}
                    </span>
                  </p>
                  {/* WHAT: Instructor/topic meta — time-ish label col scales with %. RISK: Low */}
                  <div className="grid w-full min-w-0 grid-cols-[minmax(4.5rem,22%)_minmax(0,1fr)] gap-x-space-2 gap-y-0.5 text-left">
                    <span className="text-ui-sm text-text-muted">Instructor</span>
                    <span className="min-w-0 truncate text-ui text-text-secondary">
                      {instructor}
                    </span>
                    <span className="text-ui-sm text-text-muted">Ongoing</span>
                    <span className="min-w-0 truncate text-ui text-text-secondary">
                      {ongoingTopic}
                    </span>
                    <span className="text-ui-sm text-text-muted">Where</span>
                    <span className="min-w-0 truncate text-ui text-text-secondary">
                      {row.location.trim() || "—"} ·{" "}
                      {scheduleModeLabel(row.mode)}
                    </span>
                  </div>
                </div>
                {/* SCREEN: Color label + Eye share one row, vertically centered together. */}
                <div
                  ref={open ? actionsRootRef : undefined}
                  className="flex h-11 w-full shrink-0 items-center justify-end gap-space-2 self-center sm:w-auto"
                >
                  <span className="inline-flex items-center gap-space-1 text-ui-sm text-text-muted">
                    <span
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: subjectColor.swatchCss }}
                      aria-hidden
                    />
                    {subjectColor.label}
                  </span>
                  <div className="relative flex h-11 min-w-[5.5rem] items-center justify-end gap-space-1">
                    <Button
                      variant="IconOnly"
                      size="md"
                      aria-label={`Show actions for ${row.courseCode}`}
                      aria-expanded={open}
                      tabIndex={open ? -1 : 0}
                      aria-hidden={open}
                      onClick={() => setRevealedId(row.id)}
                      className={cn(
                        "transition-opacity duration-150 ease-out",
                        open
                          ? "pointer-events-none absolute opacity-0"
                          : "opacity-100",
                      )}
                    >
                      <Eye className="size-6" aria-hidden />
                    </Button>
                    <div
                      className={cn(
                        "flex items-center justify-center gap-space-1 transition-opacity duration-150 ease-out",
                        open
                          ? "opacity-100"
                          : "pointer-events-none absolute opacity-0",
                      )}
                      aria-hidden={!open}
                    >
                      <Button
                        variant="IconOnly"
                        size="md"
                        tabIndex={open ? 0 : -1}
                        aria-label={`Edit ${row.courseCode}`}
                        onClick={() => {
                          setRevealedId(null);
                          onEdit(row);
                        }}
                      >
                        <Pencil className="size-6" aria-hidden />
                      </Button>
                      <Button
                        variant="IconOnly"
                        size="md"
                        tabIndex={open ? 0 : -1}
                        aria-label={`Delete ${row.courseCode}`}
                        onClick={() => {
                          setRevealedId(null);
                          setPendingDelete(row);
                        }}
                      >
                        <Trash2 className="size-6 text-status-error" aria-hidden />
                      </Button>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <DeleteConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(next) => {
          if (!next) setPendingDelete(null);
        }}
        title="Delete class?"
        description={
          pendingDelete
            ? `Remove “${pendingDelete.courseCode}” from your schedule? This cannot be undone.`
            : "This action cannot be undone."
        }
        confirmLabel="Delete class"
        onConfirm={() => {
          if (!pendingDelete) return;
          onDelete(pendingDelete);
        }}
      />
    </div>
  );
}
