"use client";

// WHAT: Study streak flame in the top bar (gold when live, grey when lost).
// SCREEN: TopBar right cluster next to notifications bell.
// HOW: First day after miss → grey; later day login → auto gold via syncStreakOnVisit.
// KEEP: size-11 tile; day count only in title/aria.
// EDIT: Flame motion in globals.css gs-flame-*; restart UX below.
// RISK: Low

/**
 * StreakBadge — flame only.
 * Miss a day → grey on next login; login again on a later day → auto gold.
 */

import { Flame } from "lucide-react";
import * as React from "react";

import {
  getStreakDays,
  streakLabel,
  syncStreakOnVisit,
  touchStreak,
} from "@/lib/streak";
import { cn } from "@/lib/utils";

export interface StreakBadgeProps {
  className?: string;
  /** @deprecated Ignored — badge is icon-only (no day count). */
  compactOnMobile?: boolean;
}

/**
 * WHAT: Filled flame — glowing gold + fire motion when live; grey when ended.
 */
function StreakFlame({ active }: { active: boolean }) {
  return (
    <span
      className="relative inline-flex size-6 shrink-0 items-center justify-center"
      aria-hidden
    >
      <Flame
        className={cn(
          "absolute inset-0 size-6",
          active
            ? "gs-flame-tongue fill-brand-gold text-brand-gold opacity-80"
            : "fill-text-disabled text-text-disabled opacity-40",
        )}
        strokeWidth={1.25}
      />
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

/** Icon-only streak — grey after a miss; auto gold on a later login day. */
export function StreakBadge({ className }: StreakBadgeProps) {
  const [days, setDays] = React.useState<number | null>(null);

  React.useEffect(() => {
    const handle = window.setTimeout(() => {
      setDays(syncStreakOnVisit());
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

  function restartStreak() {
    if (active) return;
    setDays(touchStreak());
  }

  return (
    <button
      type="button"
      data-slot="gs-streak-badge"
      data-streak={active ? "active" : "ended"}
      title={
        days == null
          ? "Study streak"
          : active
            ? `${streakLabel(days)} streak`
            : "Streak ended — comes back gold next login day"
      }
      aria-label={
        days == null
          ? "Study streak"
          : active
            ? `Study streak, ${streakLabel(days)} ongoing`
            : "Streak ended. Returns gold on your next login day"
      }
      onClick={restartStreak}
      className={cn(
        "gs-float-btn inline-flex size-11 shrink-0 items-center justify-center rounded-[14px] border outline-none",
        "focus-visible:focus-ring",
        active
          ? "border-brand-gold/50 bg-[color-mix(in_srgb,var(--brand-gold)_16%,var(--bg-subtle))]"
          : "border-border-default bg-bg-subtle",
        className,
      )}
    >
      <StreakFlame active={active} />
    </button>
  );
}
