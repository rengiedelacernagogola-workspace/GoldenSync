"use client";

// WHAT: Study streak counter (flame icon + "N days") in the top bar.
// SCREEN: TopBar right cluster next to notifications bell.
// HOW: Reads/writes localStorage via lib/streak; defers show until mount (no SSR flicker).
// KEEP: Height matches IconOnly sm button; days label from streakLabel().
// EDIT: Icon or copy here — streak rules stay in @/lib/streak.
// RISK: Low

/**
 * StreakBadge — flame + day count beside TopBar notifications.
 * RULE: avoid SSR→client flicker (0 days → N days) by waiting for mount.
 */

import { Flame } from "lucide-react";
import * as React from "react";

import {
  getStreakDays,
  streakLabel,
  touchStreak,
} from "@/lib/streak";
import { cn } from "@/lib/utils";

export interface StreakBadgeProps {
  className?: string;
  /** WHAT: Phone shows digit only so TopBar actions fit at ~320px. */
  compactOnMobile?: boolean;
}

/** Same control height as notification IconOnly sm; small lettering for days. */
export function StreakBadge({
  className,
  compactOnMobile = false,
}: StreakBadgeProps) {
  const [days, setDays] = React.useState<number | null>(null);

  React.useEffect(() => {
    const handle = window.setTimeout(() => {
      setDays(touchStreak());
    }, 0);
    return () => window.clearTimeout(handle);
  }, []);

  React.useEffect(() => {
    function onStorage(e: StorageEvent) {
      if (e.key === "gs-study-streak") setDays(getStreakDays());
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const label = days == null ? "…" : streakLabel(days);

  return (
    <div
      data-slot="gs-streak-badge"
      title={days == null ? "Study streak" : `${streakLabel(days)} streak`}
      aria-label={
        days == null
          ? "Study streak"
          : `Study streak, ${streakLabel(days)} ongoing`
      }
      className={cn(
        "inline-flex h-9 max-w-full items-center gap-0.5 rounded-md px-space-1 sm:gap-1 sm:px-space-2",
        "text-text-muted",
        className,
      )}
    >
      <Flame
        className="gs-flame-flicker size-5 shrink-0 text-status-warning sm:size-6"
        strokeWidth={2}
        aria-hidden
      />
      {compactOnMobile ? (
        <>
          <span className="min-w-0 text-ui-sm font-medium leading-none tracking-tight text-text-secondary tabular-nums sm:hidden">
            {days == null ? "…" : days}
          </span>
          <span className="hidden min-w-[2.75rem] text-ui-sm font-medium leading-none tracking-tight text-text-secondary whitespace-nowrap tabular-nums sm:inline">
            {label}
          </span>
        </>
      ) : (
        <span className="min-w-0 text-ui-sm font-medium leading-none tracking-tight text-text-secondary whitespace-nowrap tabular-nums sm:min-w-[2.75rem]">
          {label}
        </span>
      )}
    </div>
  );
}
