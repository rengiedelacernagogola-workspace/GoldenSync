"use client";

// WHAT: Study streak counter (flame icon + "N days") in the top bar.
// SCREEN: TopBar right cluster next to notifications bell.
// HOW: localStorage via lib/streak; bright gold live flame when active, grey when ended.
// KEEP: size-11 tile like IconOnly; day count only in title/aria (not visible).
// EDIT: Flame motion in globals.css gs-flame-*; colors below.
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
  /** @deprecated Ignored — badge is icon-only (no day count). */
  compactOnMobile?: boolean;
}

/**
 * WHAT: Filled flame — glowing gold + fire motion when streak is live; grey when ended.
 */
function StreakFlame({ active }: { active: boolean }) {
  return (
    <span
      className="relative inline-flex size-6 shrink-0 items-center justify-center"
      aria-hidden
    >
      {/* Outer tongue — faster wobble */}
      <Flame
        className={cn(
          "absolute inset-0 size-6",
          active
            ? "gs-flame-tongue fill-brand-gold text-brand-gold opacity-80"
            : "fill-text-disabled text-text-disabled opacity-40",
        )}
        strokeWidth={1.25}
      />
      {/* Core — slower flicker + gold glow */}
      <Flame
        className={cn(
          "relative size-6",
          active
            ? "gs-flame-live fill-brand-gold text-brand-gold"
            : "fill-text-disabled/90 text-text-disabled",
        )}
        strokeWidth={1.5}
      />
    </span>
  );
}

/** Icon-only streak control — day count is only in title/aria, not on screen. */
export function StreakBadge({ className }: StreakBadgeProps) {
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

  const active = (days ?? 0) > 0;

  return (
    <div
      data-slot="gs-streak-badge"
      data-streak={active ? "active" : "ended"}
      title={
        days == null
          ? "Study streak"
          : active
            ? `${streakLabel(days)} streak`
            : "Streak ended"
      }
      aria-label={
        days == null
          ? "Study streak"
          : active
            ? `Study streak, ${streakLabel(days)} ongoing`
            : "Study streak ended"
      }
      className={cn(
        "inline-flex size-11 shrink-0 items-center justify-center rounded-[10px] border",
        active
          ? "border-brand-gold/45 bg-[color-mix(in_srgb,var(--brand-gold)_14%,var(--bg-subtle))]"
          : "border-border-default bg-bg-subtle",
        className,
      )}
    >
      <StreakFlame active={active} />
    </div>
  );
}
