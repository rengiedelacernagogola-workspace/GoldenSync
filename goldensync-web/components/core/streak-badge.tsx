"use client";

// WHAT: Study streak flame — hover/tap shows day count; gold while consecutive contribution days hold.
// HOW: Server SSOT via useLiveData; effectiveStreakDays (miss a day → 0 until next score save adds 1).
// SCREEN: TopBar right cluster. KEEP: size-11 tile; count only in tooltip. RISK: Low

import { Flame } from "lucide-react";
import * as React from "react";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useLiveData } from "@/hooks/use-live-data";
import {
  DEFAULT_STREAK_TIMEZONE,
  effectiveStreakDays,
  streakLabel,
} from "@/lib/domain/streak";
import { cn } from "@/lib/utils";

export interface StreakBadgeProps {
  className?: string;
  /** @deprecated Ignored — badge is icon-only (count in tooltip). */
  compactOnMobile?: boolean;
}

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

/** Flame + tooltip count. +1 on score contribution that day; miss a day → resets on next save. */
export function StreakBadge({ className }: StreakBadgeProps) {
  const live = useLiveData();
  const [open, setOpen] = React.useState(false);

  const days =
    live.me == null
      ? null
      : effectiveStreakDays(
          live.me.currentStreak,
          live.me.lastActiveDate,
          live.me.timezone || DEFAULT_STREAK_TIMEZONE,
        );
  const active = (days ?? 0) > 0;

  const tip =
    days == null
      ? "Study streak"
      : active
        ? `${streakLabel(days)} streak`
        : "0 days — save a score today to start again";

  const aria =
    days == null
      ? "Study streak"
      : active
        ? `Study streak, ${streakLabel(days)} ongoing`
        : "Streak ended. Save a score today to start again";

  return (
    <Tooltip open={open} onOpenChange={setOpen}>
      <TooltipTrigger
        delay={0}
        render={
          <button
            type="button"
            data-slot="gs-streak-badge"
            data-streak={active ? "active" : "ended"}
            aria-label={aria}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className={cn(
              "gs-float-btn inline-flex size-11 shrink-0 items-center justify-center rounded-[14px] border outline-none",
              "focus-visible:focus-ring",
              active
                ? "border-brand-gold/50 bg-[color-mix(in_srgb,var(--brand-gold)_16%,var(--bg-subtle))]"
                : "border-border-default bg-bg-subtle",
              className,
            )}
          />
        }
      >
        <StreakFlame active={active} />
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={8}>
        {tip}
      </TooltipContent>
    </Tooltip>
  );
}
