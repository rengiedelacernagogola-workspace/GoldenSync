"use client";

// WHAT: Pixel-accurate GitHub-style contribution heatmap for the current calendar year (Jan to Dec).
// HOW: Builds week columns x 7 day rows from the Sunday on/before Jan 1,
//      fetches GET /api/contributions/heatmap lazily via IntersectionObserver,
//      colors cells with data-l="0..4", and uses one shared fixed #cg-tooltip.
// SCREEN: Rendered inside /attendance below the 4 summary cards.
// EDIT: Adjust countToLevel() thresholds or footerLinkText if needed.
// KEEP: Cell sizing (square, 3px gap) and data-l selectors match contribution-graph.css.
// RISK: Low — read-only visualization with keyboard + touch accessibility.

import { SlidersHorizontal, X } from "lucide-react";
import * as React from "react";
import { createPortal } from "react-dom";

import { fetchContributionHistory } from "@/lib/api/contributions";
import type { ActivityDto } from "@/lib/api/activity";
import { formatActivityTime } from "@/lib/activity/activity-log";
import { cn } from "@/lib/utils";

import "./contribution-graph.css";

const HOW_WE_COUNT_ITEMS = [
  "Adding a subject",
  "Finishing topics or checklist items",
  "Editing system data (syllabus, notes, schedule, semester, and similar)",
  "Using the grade calculator",
  "Any other GoldenSync action that updates your study data",
] as const;

type InfoRangeMode = "15" | "30" | "day";

function shiftLocalIso(iso: string, deltaDays: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y, (m ?? 1) - 1, d ?? 1);
  dt.setDate(dt.getDate() + deltaDays);
  return toIsoLocal(dt);
}

function formatInfoWhen(iso: string): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return "";
  const absolute = new Date(ms).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
  return `${formatActivityTime(ms)} · ${absolute}`;
}

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

const STALE_REFRESH_MS = 5 * 60 * 1000;
const MS_PER_DAY = 86_400_000;

export interface ContributionGraphHandle {
  /** Re-fetch the full calendar year range. */
  refresh: () => Promise<void>;
  /** Re-fetch only today's count and patch today's cell without full re-render. */
  refreshToday: () => Promise<void>;
}

export interface ContributionGraphProps {
  apiEndpoint?: string;
  userId?: string;
  userName?: string;
  timezone?: string;
  enabled?: boolean;
  /** Active semester label shown centered in the card header. */
  currentSemesterLabel?: string | null;
  /** School year (year-level name, e.g. "First Year") shown centered in the card header. */
  schoolYearLabel?: string | null;
  footerLinkText?: string;
  onCellClick?: (date: string, count: number) => void;
}

type CellMeta = {
  date: string; // YYYY-MM-DD
  weekIndex: number;
  dayIndex: number;
  isFuture: boolean; // true = day after today (not clickable, no tooltip; shown as a black block)
  outsideYear: boolean; // true = padding day from the previous or next year (shown blank)
  fullLabelDate: string; // e.g. "Monday, November 28, 2026"
};

// WHAT: Maps a daily contribution count to GitHub's 5 color levels (0..4).
// EDIT: Change thresholds (1-3, 4-6, 7-9, 10+) here. RISK: Low.
function countToLevel(count: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0;
  if (count <= 3) return 1;
  if (count <= 6) return 2;
  if (count <= 9) return 3;
  return 4;
}

function toIsoLocal(dt: Date): string {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatFullDate(dt: Date): string {
  return dt.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function formatContributionText(count: number, fullDate: string): string {
  if (count <= 0) return `No contributions on ${fullDate}`;
  if (count === 1) return `1 contribution on ${fullDate}`;
  return `${count} contributions on ${fullDate}`;
}

// WHAT: Builds the calendar-year grid (Jan 1 to Dec 31) with Jan-first month names and month dividers.
// HOW: Columns start on the Sunday on/before Jan 1 and end on the Saturday on/after Dec 31.
//      Each month name is centered over the columns spanned by that month's days.
// RISK: Low — pure date math in client timezone.
function buildCalendarGrid() {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayIso = toIsoLocal(today);
  const year = today.getFullYear();

  const yearStart = new Date(year, 0, 1);
  const yearEnd = new Date(year, 11, 31);
  const yearStartIso = toIsoLocal(yearStart);
  const yearEndIso = toIsoLocal(yearEnd);

  // First column: Sunday on or before Jan 1
  const startSunday = new Date(yearStart);
  startSunday.setDate(yearStart.getDate() - yearStart.getDay());

  // Last column: Saturday on or after Dec 31
  const endSaturday = new Date(yearEnd);
  endSaturday.setDate(yearEnd.getDate() + (6 - yearEnd.getDay()));

  const totalDays =
    Math.round((endSaturday.getTime() - startSunday.getTime()) / MS_PER_DAY) + 1;
  const weekCount = Math.ceil(totalDays / 7);

  // Month spans: each month name is centered over the columns its days occupy
  const dayOffset = (dt: Date) =>
    Math.round((dt.getTime() - startSunday.getTime()) / MS_PER_DAY);
  const monthSpans = Array.from({ length: 12 }, (_, m) => ({
    label: SHORT_MONTHS[m],
    startCol: Math.floor(dayOffset(new Date(year, m, 1)) / 7),
    endCol: Math.floor(dayOffset(new Date(year, m + 1, 0)) / 7),
  }));

  const weeks: CellMeta[][] = [];
  for (let w = 0; w < weekCount; w++) {
    const col: CellMeta[] = [];
    for (let d = 0; d < 7; d++) {
      const cellDate = new Date(startSunday);
      cellDate.setDate(startSunday.getDate() + w * 7 + d);
      const iso = toIsoLocal(cellDate);
      const inYear = iso >= yearStartIso && iso <= yearEndIso;
      col.push({
        date: iso,
        weekIndex: w,
        dayIndex: d,
        isFuture: iso > todayIso,
        outsideYear: !inYear,
        fullLabelDate: formatFullDate(cellDate),
      });
    }
    weeks.push(col);
  }

  return {
    weeks,
    weekCount,
    monthSpans,
    fromIso: yearStartIso,
    todayIso,
  };
}

export const ContributionGraph = React.forwardRef<
  ContributionGraphHandle,
  ContributionGraphProps
>(function ContributionGraph(
  {
    apiEndpoint = "/api/contributions/heatmap",
    userName = "Student",
    timezone,
    enabled = true,
    currentSemesterLabel = null,
    schoolYearLabel = null,
    footerLinkText = "Learn how we count contributions",
    onCellClick,
  },
  ref,
) {
  const calendar = React.useMemo(() => buildCalendarGrid(), []);
  const [howOpen, setHowOpen] = React.useState(false);
  const [infoOpen, setInfoOpen] = React.useState(false);
  const [infoMode, setInfoMode] = React.useState<InfoRangeMode>("15");
  const [infoDay, setInfoDay] = React.useState(calendar.todayIso);
  const [infoItems, setInfoItems] = React.useState<ActivityDto[]>([]);
  const [infoStatus, setInfoStatus] = React.useState<
    "idle" | "loading" | "loaded" | "error"
  >("idle");
  const [infoFilterOpen, setInfoFilterOpen] = React.useState(false);
  const infoFilterRef = React.useRef<HTMLDivElement | null>(null);

  const infoFilterLabel = React.useMemo(() => {
    if (infoMode === "day") return "Day";
    if (infoMode === "30") return "30 days";
    return "15 days";
  }, [infoMode]);
  // WHAT: Today's month and day (e.g. "December 4") for the centered header.
  const todayMonthDay = React.useMemo(
    () =>
      new Date().toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
      }),
    [],
  );
  const gridStyle = React.useMemo(
    () => ({ "--cg-weeks": calendar.weekCount }) as React.CSSProperties,
    [calendar.weekCount],
  );
  const resolvedTz = React.useMemo(
    () =>
      timezone ||
      (typeof Intl !== "undefined"
        ? Intl.DateTimeFormat().resolvedOptions().timeZone
        : "UTC"),
    [timezone],
  );

  const [counts, setCounts] = React.useState<Record<string, number>>({});
  const [status, setStatus] = React.useState<
    "idle" | "loading" | "loaded" | "error"
  >(enabled ? "loading" : "loaded");
  const [liveAnnouncement, setLiveAnnouncement] = React.useState("");

  const containerRef = React.useRef<HTMLElement | null>(null);
  const cardRef = React.useRef<HTMLDivElement | null>(null);
  const tooltipRef = React.useRef<HTMLDivElement | null>(null);
  const abortRef = React.useRef<AbortController | null>(null);
  const lastFetchedAtRef = React.useRef<number>(0);
  const touchTimerRef = React.useRef<number | null>(null);
  const hasFetchedRef = React.useRef<boolean>(false);

  // WHAT: Creates ONE shared fixed #cg-tooltip in document.body and removes it on unmount.
  // RISK: Low — avoids creating/destroying tooltip DOM nodes on every hover.
  React.useEffect(() => {
    if (typeof document === "undefined") return;
    let tip = document.getElementById("cg-tooltip") as HTMLDivElement | null;
    let created = false;
    if (!tip) {
      tip = document.createElement("div");
      tip.id = "cg-tooltip";
      tip.setAttribute("role", "tooltip");
      document.body.appendChild(tip);
      created = true;
    }
    tooltipRef.current = tip;

    return () => {
      if (touchTimerRef.current !== null) {
        window.clearTimeout(touchTimerRef.current);
      }
      if (created && tip?.parentNode) {
        tip.parentNode.removeChild(tip);
      }
    };
  }, []);

  const hideTooltip = React.useCallback(() => {
    const tip = tooltipRef.current;
    if (!tip) return;
    tip.classList.remove("show", "flipped");
  }, []);

  // WHAT: Positions the shared #cg-tooltip centered above the hovered/focused cell,
  //       clamping to card/viewport edges and flipping below if too close to the top.
  const showTooltipForCell = React.useCallback(
    (cellEl: HTMLElement, cell: CellMeta, count: number) => {
      const tip = tooltipRef.current;
      if (!tip || cell.isFuture) return;

      const countPart =
        count <= 0
          ? "No contributions"
          : count === 1
            ? "<strong>1</strong> contribution"
            : `<strong>${count}</strong> contributions`;
      tip.innerHTML = `${countPart} on ${cell.fullLabelDate}`;
      tip.classList.remove("flipped");
      tip.classList.add("show");

      const rect = cellEl.getBoundingClientRect();
      const tipRect = tip.getBoundingClientRect();
      const cardRect = cardRef.current?.getBoundingClientRect();
      const pad = 8;

      let left = rect.left + rect.width / 2;
      const halfW = tipRect.width / 2;
      const minLeft = Math.max(pad, cardRect?.left ?? pad) + halfW;
      const maxLeft =
        Math.min(
          window.innerWidth - pad,
          cardRect?.right ?? window.innerWidth - pad,
        ) - halfW;

      if (left < minLeft) left = minLeft;
      if (left > maxLeft) left = maxLeft;

      let top = rect.top - tipRect.height - 10;
      if (top < pad) {
        top = rect.bottom + 10;
        tip.classList.add("flipped");
      }

      tip.style.left = `${Math.round(left)}px`;
      tip.style.top = `${Math.round(top)}px`;
    },
    [],
  );

  // WHAT: Fetches the full calendar-year heatmap from GET /api/contributions/heatmap.
  const fetchFull = React.useCallback(async () => {
    if (!enabled) {
      setStatus("loaded");
      return;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setStatus("loading");

    try {
      const qs = new URLSearchParams({
        from: calendar.fromIso,
        to: calendar.todayIso,
        timezone: resolvedTz,
      });
      const res = await fetch(`${apiEndpoint}?${qs.toString()}`, {
        signal: controller.signal,
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as { data?: Record<string, number> };
      setCounts(json.data ?? {});
      lastFetchedAtRef.current = Date.now();
      setStatus("loaded");
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") return;
      setStatus("error");
    }
  }, [apiEndpoint, calendar.fromIso, calendar.todayIso, enabled, resolvedTz]);

  // WHAT: Re-fetches ONLY today's count and patches today's cell directly.
  const fetchTodayOnly = React.useCallback(async () => {
    if (!enabled) return;
    try {
      const qs = new URLSearchParams({
        from: calendar.todayIso,
        to: calendar.todayIso,
        timezone: resolvedTz,
      });
      const res = await fetch(`${apiEndpoint}?${qs.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const json = (await res.json()) as { data?: Record<string, number> };
      const todayCount = json.data?.[calendar.todayIso] ?? 0;

      // Patch DOM attribute immediately for zero-jank feedback
      const el = cardRef.current?.querySelector<HTMLElement>(
        `[data-date="${calendar.todayIso}"]`,
      );
      if (el) {
        el.setAttribute("data-l", String(countToLevel(todayCount)));
      }
      setCounts((prev) => ({ ...prev, [calendar.todayIso]: todayCount }));
    } catch {
      // Ignore silent today-only refresh errors
    }
  }, [apiEndpoint, calendar.todayIso, enabled, resolvedTz]);

  React.useImperativeHandle(
    ref,
    () => ({
      refresh: fetchFull,
      refreshToday: fetchTodayOnly,
    }),
    [fetchFull, fetchTodayOnly],
  );

  // WHAT: Lazy-load via IntersectionObserver (threshold: 0.1), disconnect after first intersection.
  React.useEffect(() => {
    if (!enabled) return;
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      hasFetchedRef.current = true;
      void fetchFull();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) && !hasFetchedRef.current) {
          hasFetchedRef.current = true;
          observer.disconnect();
          void fetchFull();
        }
      },
      { threshold: 0.1 },
    );
    observer.observe(node);

    return () => {
      observer.disconnect();
      abortRef.current?.abort();
    };
  }, [enabled, fetchFull]);

  // WHAT: Auto-refresh on window focus if data is older than 5 minutes.
  React.useEffect(() => {
    if (!enabled) return;
    const onVisibility = () => {
      if (
        document.visibilityState === "visible" &&
        hasFetchedRef.current &&
        Date.now() - lastFetchedAtRef.current > STALE_REFRESH_MS
      ) {
        void fetchFull();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [enabled, fetchFull]);

  // WHAT: On mobile (< 480px), snap scroll to the right so the most recent weeks are visible first.
  React.useEffect(() => {
    const card = cardRef.current;
    if (!card || typeof window === "undefined") return;
    if (window.innerWidth < 480) {
      card.scrollLeft = card.scrollWidth;
    }
  }, [status]);

  // WHAT: Close touch tooltip when tapping outside the card.
  React.useEffect(() => {
    const onOutsideTouch = (e: TouchEvent) => {
      if (!cardRef.current?.contains(e.target as Node)) {
        hideTooltip();
      }
    };
    document.addEventListener("touchstart", onOutsideTouch, { passive: true });
    return () => document.removeEventListener("touchstart", onOutsideTouch);
  }, [hideTooltip]);

  // WHAT: Escape closes filter menu first, then Learn-how / contribution-info cards.
  React.useEffect(() => {
    if (!howOpen && !infoOpen && !infoFilterOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (infoFilterOpen) {
        setInfoFilterOpen(false);
        return;
      }
      if (infoOpen) setInfoOpen(false);
      else setHowOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [howOpen, infoOpen, infoFilterOpen]);

  // WHAT: Click outside the Filter menu closes it (keeps the info dialog open).
  React.useEffect(() => {
    if (!infoFilterOpen) return;
    const onPointer = (e: MouseEvent | TouchEvent) => {
      const node = infoFilterRef.current;
      if (node && !node.contains(e.target as Node)) {
        setInfoFilterOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("touchstart", onPointer, { passive: true });
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("touchstart", onPointer);
    };
  }, [infoFilterOpen]);

  React.useEffect(() => {
    if (!infoOpen) setInfoFilterOpen(false);
  }, [infoOpen]);

  const infoRange = React.useMemo(() => {
    const today = calendar.todayIso;
    if (infoMode === "day") {
      const day = infoDay || today;
      return { from: day, to: day };
    }
    const days = infoMode === "30" ? 29 : 14;
    return { from: shiftLocalIso(today, -days), to: today };
  }, [calendar.todayIso, infoDay, infoMode]);

  // WHAT: Load contribution activity rows when the info dialog opens or filters change.
  React.useEffect(() => {
    if (!infoOpen || !enabled) return;
    let cancelled = false;
    setInfoStatus("loading");
    void fetchContributionHistory({
      from: infoRange.from,
      to: infoRange.to,
      timezone: resolvedTz,
    })
      .then((res) => {
        if (cancelled) return;
        setInfoItems(res.data ?? []);
        setInfoStatus("loaded");
      })
      .catch(() => {
        if (cancelled) return;
        setInfoItems([]);
        setInfoStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, infoOpen, infoRange.from, infoRange.to, resolvedTz]);

  // WHAT: Arrow-key navigation (up/down = day, left/right = week), Enter/Space popup, Escape close.
  function handleCellKeyDown(
    e: React.KeyboardEvent<HTMLDivElement>,
    cell: CellMeta,
    count: number,
  ) {
    if (e.key === "Escape") {
      hideTooltip();
      return;
    }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      showTooltipForCell(e.currentTarget, cell, count);
      setLiveAnnouncement(formatContributionText(count, cell.fullLabelDate));
      onCellClick?.(cell.date, count);
      return;
    }

    let nextW = cell.weekIndex;
    let nextD = cell.dayIndex;
    if (e.key === "ArrowUp") nextD = Math.max(0, cell.dayIndex - 1);
    else if (e.key === "ArrowDown") nextD = Math.min(6, cell.dayIndex + 1);
    else if (e.key === "ArrowLeft") nextW = Math.max(0, cell.weekIndex - 1);
    else if (e.key === "ArrowRight")
      nextW = Math.min(calendar.weekCount - 1, cell.weekIndex + 1);
    else return;

    e.preventDefault();
    const nextCell = calendar.weeks[nextW]?.[nextD];
    if (!nextCell || nextCell.isFuture) return;
    const target = cardRef.current?.querySelector<HTMLElement>(
      `[data-date="${nextCell.date}"]`,
    );
    target?.focus();
  }

  return (
    <figure
      ref={containerRef}
      className="cg-figure"
      aria-label={`${userName}'s contribution activity over the past year`}
    >
      <div ref={cardRef} className="cg-card gs-glass">
        {/* Centered header: current semester, school year, and today's month and day */}
        <header className="cg-header">
          <span className="cg-header-title">
            {currentSemesterLabel ?? "No semester"}
          </span>
          <span className="cg-header-sub">
            {schoolYearLabel ? `${schoolYearLabel} · ` : ""}
            {todayMonthDay}
          </span>
        </header>

        {status === "error" ? (
          <div className="cg-error" role="alert">
            <span>Could not load contribution data.</span>
            <button
              type="button"
              className="cg-retry-btn"
              onClick={() => void fetchFull()}
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="cg-scroll">
            <div className="cg-inner">
            {/* All 7 day labels: Sun through Sat */}
            <div className="cg-days" aria-hidden="true">
              {DAY_LABELS.map((label) => (
                <div key={label} className="cg-day">
                  {label}
                </div>
              ))}
            </div>

            <div className="cg-area">
              {/* Month names (Jan to Dec), each centered over its own month's columns */}
              <div className="cg-months" aria-hidden="true" style={gridStyle}>
                {calendar.monthSpans.map((m) => (
                  <div
                    key={m.label}
                    className="cg-mcell"
                    style={{
                      gridRow: 1,
                      gridColumn: `${m.startCol + 1} / ${m.endCol + 2}`,
                    }}
                  >
                    {m.label}
                  </div>
                ))}
              </div>

              {/* Week columns x 7 day cells */}
              <div
                className="cg-weeks"
                role="grid"
                aria-label="Contribution graph"
                style={gridStyle}
              >
                {calendar.weeks.map((week, wIdx) => (
                  <div key={wIdx} className="cg-week" role="row">
                    {week.map((cell) => {
                      const count = counts[cell.date] ?? 0;
                      const level = countToLevel(count);
                      const ariaText = formatContributionText(
                        count,
                        cell.fullLabelDate,
                      );
                      const cellClass = cell.outsideYear
                        ? "cg-cell ghost"
                        : status === "loading"
                          ? "cg-cell loading"
                          : "cg-cell loaded";

                      return (
                        <div
                          key={cell.date}
                          role="gridcell"
                          data-date={cell.date}
                          data-l={level}
                          tabIndex={cell.isFuture ? -1 : 0}
                          aria-label={cell.isFuture ? undefined : ariaText}
                          aria-hidden={cell.isFuture ? "true" : undefined}
                          className={cellClass}
                          onMouseEnter={(e) =>
                            showTooltipForCell(e.currentTarget, cell, count)
                          }
                          onMouseMove={(e) =>
                            showTooltipForCell(e.currentTarget, cell, count)
                          }
                          onMouseLeave={hideTooltip}
                          onFocus={(e) => {
                            if (cell.isFuture) return;
                            showTooltipForCell(e.currentTarget, cell, count);
                            setLiveAnnouncement(ariaText);
                          }}
                          onBlur={hideTooltip}
                          onKeyDown={(e) => handleCellKeyDown(e, cell, count)}
                          onClick={() => {
                            if (!cell.isFuture) onCellClick?.(cell.date, count);
                          }}
                          onTouchStart={(e) => {
                            if (cell.isFuture) return;
                            showTooltipForCell(e.currentTarget, cell, count);
                            if (touchTimerRef.current !== null) {
                              window.clearTimeout(touchTimerRef.current);
                            }
                            touchTimerRef.current = window.setTimeout(
                              hideTooltip,
                              2500,
                            );
                          }}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
          </div>
        )}

        <figcaption className="cg-footer">
          <div className="cg-footer-links">
            <button
              type="button"
              className="cg-footer-link"
              aria-haspopup="dialog"
              aria-expanded={howOpen}
              onClick={() => setHowOpen(true)}
            >
              {footerLinkText}
            </button>
            <button
              type="button"
              className="cg-footer-link"
              aria-haspopup="dialog"
              aria-expanded={infoOpen}
              onClick={() => {
                setInfoMode("15");
                setInfoDay(calendar.todayIso);
                setInfoOpen(true);
              }}
            >
              See Contribution Information..
            </button>
          </div>
          <div className="cg-legend" aria-label="Contribution color legend">
            <span>Less</span>
            <span className="cg-lcell" data-l="0" aria-hidden="true" />
            <span className="cg-lcell" data-l="1" aria-hidden="true" />
            <span className="cg-lcell" data-l="2" aria-hidden="true" />
            <span className="cg-lcell" data-l="3" aria-hidden="true" />
            <span className="cg-lcell" data-l="4" aria-hidden="true" />
            <span>More</span>
          </div>
        </figcaption>
      </div>

      {/* Visually-hidden screen reader live region */}
      <div className="cg-sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {howOpen && typeof document !== "undefined"
        ? createPortal(
            <div
              className="gs-overlay-backdrop fixed inset-0 z-[200] flex items-center justify-center overflow-y-auto p-space-4"
              role="presentation"
              onClick={(e) => {
                if (e.target === e.currentTarget) setHowOpen(false);
              }}
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="cg-how-title"
                className="gs-glass gs-glass-overlay cg-how-card relative flex w-full max-w-[min(420px,calc(100%-2rem))] flex-col gap-space-3 rounded-[24px] p-space-4 text-white sm:p-space-5"
              >
                <div className="flex items-start justify-between gap-space-3">
                  <h2
                    id="cg-how-title"
                    className="text-heading-md font-semibold text-white"
                  >
                    How we count contributions
                  </h2>
                  <button
                    type="button"
                    className="gs-float-btn inline-flex size-9 shrink-0 items-center justify-center rounded-[14px] border border-white/20 bg-white/10 text-white"
                    aria-label="Close"
                    onClick={() => setHowOpen(false)}
                  >
                    <X className="size-4" aria-hidden />
                  </button>
                </div>
                <p className="text-body-sm text-white/85">
                  Each square is one day. Darker green means more GoldenSync
                  activity that day. These actions each count as one
                  contribution:
                </p>
                <ul className="cg-how-list flex list-disc flex-col gap-1.5 pl-5 text-body-sm text-white/90">
                  {HOW_WE_COUNT_ITEMS.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>,
            document.body,
          )
        : null}

      {infoOpen && typeof document !== "undefined"
        ? createPortal(
            <div
              className="gs-overlay-backdrop fixed inset-0 z-[200] flex items-center justify-center overflow-y-auto p-3 sm:p-space-4"
              role="presentation"
              onClick={(e) => {
                if (e.target === e.currentTarget) setInfoOpen(false);
              }}
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="cg-info-title"
                className="gs-glass gs-glass-overlay cg-how-card cg-info-card relative my-auto flex max-h-[min(88dvh,640px)] w-full max-w-[min(520px,100%)] flex-col gap-space-3 overflow-hidden rounded-[24px] p-3 text-center text-white sm:p-space-5"
              >
                {/* WHAT: Phone-safe header — actions top-right on their own row; title never overlaps. */}
                <div
                  ref={infoFilterRef}
                  className="relative flex shrink-0 flex-col gap-2"
                >
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      aria-haspopup="menu"
                      aria-expanded={infoFilterOpen}
                      aria-label={`Filter contributions, ${infoFilterLabel}`}
                      title={`Filter · ${infoFilterLabel}`}
                      onClick={() => setInfoFilterOpen((open) => !open)}
                      className={cn(
                        "gs-float-btn inline-flex size-9 shrink-0 items-center justify-center rounded-[14px] border border-white/20 bg-white/10 text-white transition-colors",
                        infoFilterOpen || infoMode !== "15"
                          ? "!border-brand-gold/55 bg-accent-glass-bg text-brand-gold"
                          : "hover:border-white/35",
                      )}
                    >
                      <SlidersHorizontal className="size-4" aria-hidden />
                    </button>
                    <button
                      type="button"
                      className="gs-float-btn inline-flex size-9 shrink-0 items-center justify-center rounded-[14px] border border-white/20 bg-white/10 text-white"
                      aria-label="Close"
                      onClick={() => setInfoOpen(false)}
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                  </div>

                  <div className="min-w-0 flex flex-col items-center gap-1 px-1">
                    <h2
                      id="cg-info-title"
                      className="text-heading-sm font-semibold text-white sm:text-heading-md"
                    >
                      Contribution information
                    </h2>
                    <p className="max-w-full break-words text-caption text-white/70">
                      {infoMode === "day"
                        ? `Activity on ${infoRange.from}`
                        : infoMode === "30"
                          ? "Last 30 days"
                          : "Last 15 days"}
                      {infoStatus === "loaded"
                        ? ` · ${infoItems.length} contribution${infoItems.length === 1 ? "" : "s"}`
                        : null}
                    </p>
                  </div>

                  {infoFilterOpen ? (
                    <div
                      role="menu"
                      aria-label="Contribution range"
                      className="gs-filter-menu absolute top-10 right-0 z-30 text-left"
                    >
                      {(
                        [
                          { id: "15", label: "15 days" },
                          { id: "30", label: "30 days" },
                          { id: "day", label: "Day" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          role="menuitemradio"
                          aria-checked={infoMode === opt.id}
                          className="gs-filter-option gs-float-btn flex w-full items-center justify-between text-left"
                          onClick={() => {
                            setInfoMode(opt.id);
                            if (opt.id !== "day") setInfoFilterOpen(false);
                          }}
                        >
                          <span>{opt.label}</span>
                          {infoMode === opt.id ? (
                            <span className="text-[10px] font-semibold text-brand-gold">
                              Active
                            </span>
                          ) : null}
                        </button>
                      ))}
                      {infoMode === "day" ? (
                        <label className="gs-filter-day">
                          <span>Pick a day</span>
                          <input
                            type="date"
                            max={calendar.todayIso}
                            value={infoDay}
                            onChange={(e) =>
                              setInfoDay(e.target.value || calendar.todayIso)
                            }
                            className="gs-float-btn w-full max-w-full border border-white/20 bg-white/10 text-white outline-none focus-visible:border-brand-gold/55"
                          />
                          <button
                            type="button"
                            className="gs-float-btn border border-brand-gold/45 bg-white/12 font-semibold text-white"
                            onClick={() => setInfoFilterOpen(false)}
                          >
                            Apply
                          </button>
                        </label>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                <div className="cg-info-list min-h-0 flex-1 overflow-y-auto overscroll-contain pr-0.5 [-webkit-overflow-scrolling:touch]">
                  {infoStatus === "loading" ? (
                    <p className="py-6 text-body-sm text-white/70">Loading…</p>
                  ) : infoStatus === "error" ? (
                    <p
                      className="py-6 text-body-sm text-[#f87171]"
                      role="alert"
                    >
                      Could not load contribution activity.
                    </p>
                  ) : infoItems.length === 0 ? (
                    <p className="py-6 text-body-sm text-white/70">
                      No contributions in this range yet.
                    </p>
                  ) : (
                    <ul className="flex flex-col gap-2 text-left">
                      {infoItems.map((item) => (
                        <li
                          key={item.id}
                          className="gs-glass-inner rounded-[14px] px-3 py-2.5"
                        >
                          <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-2">
                            <p className="min-w-0 text-ui-sm font-semibold break-words text-white">
                              {item.title}
                            </p>
                            <span className="shrink-0 text-[11px] text-white/55">
                              {formatInfoWhen(item.createdAt)}
                            </span>
                          </div>
                          {item.detail ? (
                            <p className="mt-0.5 text-caption break-words text-white/75">
                              {item.detail}
                            </p>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </figure>
  );
});
