"use client";

// WHAT: Study streak counter (flame icon + "N days") in the top bar.
// SCREEN: TopBar right cluster next to notifications bell.
// HOW: Reads/writes localStorage via lib/streak; defers show until mount (no SSR flicker).
// KEEP: Height matches IconOnly tile (size-11); days label from streakLabel().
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

/** Same control height as notification IconOnly tile; small lettering for days. */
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
        "inline-flex h-11 max-w-full shrink-0 items-center gap-1 rounded-[10px] border border-border-default bg-bg-subtle px-space-2 sm:gap-1.5 sm:px-space-3",
        "text-text-muted",
        className,
      )}
    >
      <Flame
        className="gs-flame-flicker size-6 shrink-0 text-status-warning"
        strokeWidth={2}
        aria-hidden
      />
      {compactOnMobile ? (
        <>
          <span className="min-w-0 text-ui-sm font-medium leading-none tracking-tight text-text-secondary tabular-nums sm:hidden">
            {days == null ? "…" : days}
          </span>
          <span className="hidden max-w-[4.5rem] truncate text-ui-sm font-medium leading-none tracking-tight text-text-secondary whitespace-nowrap tabular-nums sm:inline">
            {label}
          </span>
        </>
      ) : (
        <span className="min-w-0 max-w-[4.5rem] truncate text-ui-sm font-medium leading-none tracking-tight text-text-secondary whitespace-nowrap tabular-nums">
          {label}
        </span>
      )}
    </div>
  );
}
