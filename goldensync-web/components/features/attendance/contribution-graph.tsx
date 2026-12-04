"use client";

// WHAT: Pixel-accurate GitHub-style contribution heatmap for the current calendar year (Jan to Dec).
// HOW: Builds week columns x 7 day rows from the Sunday on/before Jan 1,
//      fetches GET /api/contributions/heatmap lazily via IntersectionObserver,
//      colors cells with data-l="0..4", and uses one shared fixed #cg-tooltip.
// SCREEN: Rendered inside /attendance below the 4 summary cards.
// EDIT: Adjust countToLevel() thresholds or footerLinkText if needed.
// KEEP: Cell sizing (square, 3px gap) and data-l selectors match contribution-graph.css.
// RISK: Low — read-only visualization with keyboard + touch accessibility.

import * as React from "react";
import "./contribution-graph.css";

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
  footerLinkHref?: string;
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
    footerLinkHref = "#how-we-count-contributions",
    footerLinkText = "Learn how we count contributions",
    onCellClick,
  },
  ref,
) {
  const calendar = React.useMemo(() => buildCalendarGrid(), []);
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
          <a
            href={footerLinkHref}
            className="cg-footer-link"
            onClick={(e) => {
              if (footerLinkHref.startsWith("#")) e.preventDefault();
            }}
          >
            {footerLinkText}
          </a>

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
    </figure>
  );
});
