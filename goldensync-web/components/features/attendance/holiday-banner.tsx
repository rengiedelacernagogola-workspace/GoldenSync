"use client";

// WHAT: Rotating banner showing upcoming Philippines holidays one at a time.
// HOW: Auto-advances every 4 seconds; supports prev/next buttons, dot jumps, and touch swipes.
// SCREEN: Top card of /attendance; shows friendly empty message if no holidays in the next 90 days.
// EDIT: Change AUTO_ROTATE_MS (4000) to speed up or slow down rotation. RISK: Low.

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import * as React from "react";

import { Button } from "@/components/core";
import type { UpcomingHolidayDto } from "@/lib/domain/holidays-ph";
import { cn } from "@/lib/utils";

const AUTO_ROTATE_MS = 4000;

function formatLongDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  return dt.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatHolidayType(type: UpcomingHolidayDto["type"]): string {
  if (type === "national") return "National Holiday";
  if (type === "special_non_working") return "Special Non-Working";
  return "School Holiday";
}

export interface HolidayBannerProps {
  holidays: UpcomingHolidayDto[];
  loading?: boolean;
}

export function HolidayBanner({ holidays, loading = false }: HolidayBannerProps) {
  const [index, setIndex] = React.useState(0);
  const touchStartX = React.useRef<number | null>(null);

  React.useEffect(() => {
    if (holidays.length <= 1) return;
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % holidays.length);
    }, AUTO_ROTATE_MS);
    return () => window.clearInterval(id);
  }, [holidays.length]);

  React.useEffect(() => {
    if (index >= holidays.length && holidays.length > 0) {
      setIndex(0);
    }
  }, [holidays.length, index]);

  const currentMonthYear = React.useMemo(
    () =>
      new Date().toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      }),
    [],
  );

  if (loading) {
    return (
      <div
        aria-busy="true"
        className="gs-glass min-h-56 w-full animate-pulse rounded-[24px] p-space-6"
      />
    );
  }

  if (holidays.length === 0) {
    return (
      <section
        aria-label="Upcoming holidays"
        className="gs-glass flex min-h-56 w-full items-center gap-space-3 rounded-[24px] px-space-4 py-space-4 sm:px-space-6"
      >
        <CalendarDays className="size-5 shrink-0 text-brand-gold" aria-hidden />
        <p className="text-body-sm text-text-secondary">
          No upcoming holidays in the next 3 months.
        </p>
      </section>
    );
  }

  const current = holidays[index] ?? holidays[0];
  const daysText =
    current.days_away === 0
      ? "Today"
      : current.days_away === 1
        ? "Tomorrow"
        : `in ${current.days_away} days`;

  function goPrev() {
    setIndex((prev) => (prev - 1 + holidays.length) % holidays.length);
  }

  function goNext() {
    setIndex((prev) => (prev + 1) % holidays.length);
  }

  return (
    <section
      aria-label="Upcoming holidays"
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null || holidays.length <= 1) return;
        const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
        const delta = endX - touchStartX.current;
        touchStartX.current = null;
        if (delta <= -40) goNext();
        if (delta >= 40) goPrev();
      }}
      className="gs-glass flex h-full min-h-56 w-full flex-col justify-between gap-space-4 rounded-[24px] p-space-4 sm:p-space-6"
    >
      <div className="flex flex-col items-center justify-center gap-space-2 text-center">
        <div className="flex min-w-0 flex-col items-center gap-space-1.5 transition-opacity duration-150 motion-reduce:transition-none">
          <div className="flex flex-wrap items-center justify-center gap-space-2 text-caption text-text-muted">
            <span>{currentMonthYear}</span>
          </div>
          <span className="rounded-md border border-border-subtle px-2 py-0.5 text-caption text-text-secondary">
            {formatHolidayType(current.type)}
          </span>
          <h3 className="text-heading-md text-text-primary [overflow-wrap:break-word]">
            {current.name}
          </h3>
          <div className="flex flex-wrap items-baseline justify-center gap-x-space-2 gap-y-space-1 text-body-sm text-text-secondary">
            <span>{formatLongDate(current.date)}</span>
            <span className="font-semibold tabular-nums text-brand-gold">
              {daysText}
            </span>
            {current.falls_on_weekend ? (
              <span className="text-caption text-text-muted">
                Falls on weekend
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {holidays.length > 1 ? (
        <div className="flex w-full min-w-0 items-center justify-between gap-space-1 border-t border-border-subtle pt-space-3">
          <Button
            variant="IconOnly"
            size="sm"
            aria-label="Previous holiday"
            className="size-9 shrink-0 p-0 sm:size-8"
            onClick={goPrev}
          >
            <ChevronLeft className="size-4" aria-hidden />
          </Button>

          <div
            role="tablist"
            aria-label="Choose upcoming holiday"
            className="flex min-w-0 flex-1 items-center justify-center gap-0.5"
          >
            {holidays.map((h, i) => (
              <button
                key={h.id}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Show ${h.name}`}
                onClick={() => setIndex(i)}
                className={cn(
                  "flex h-8 w-5 shrink-0 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-primary",
                )}
              >
                <span
                  className={cn(
                    "block h-2 w-2 rounded-full transition-transform duration-150 motion-reduce:transition-none",
                    i === index
                      ? "scale-125 bg-accent-primary"
                      : "bg-border-default opacity-60 hover:opacity-100",
                  )}
                />
              </button>
            ))}
          </div>

          <Button
            variant="IconOnly"
            size="sm"
            aria-label="Next holiday"
            className="size-9 shrink-0 p-0 sm:size-8"
            onClick={goNext}
          >
            <ChevronRight className="size-4" aria-hidden />
          </Button>
        </div>
      ) : null}
    </section>
  );
}
