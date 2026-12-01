"use client"; // WHAT: Client component for interactive buttons and menus. RISK: Low

/**
 * TopBar — page chrome above content (Figma Dashboard Top bar `69:2025`, UI-050).
 * FLOW: title left · notifications · theme · SemesterPicker · Add Subject.
 * RULE: EmptySubjects hides Add Subject in top bar (DEC-049 — CTA only in EmptyState).
 */

import { Menu, Plus, Search } from "lucide-react";
import * as React from "react";

import { Button } from "@/components/core/button";
import { NotificationsMenu } from "@/components/core/notifications-menu";
import { SemesterPicker } from "@/components/core/semester-picker";
import { StreakBadge } from "@/components/core/streak-badge";
import { ThemeToggle } from "@/components/core/theme-toggle";
import { openCommandPalette } from "@/lib/events/app-events";
import { cn } from "@/lib/utils";

// WHAT: Options for the header bar (title, semester, hide buttons). EDIT: Per-page props from AppShell. RISK: Low
export interface TopBarProps extends React.HTMLAttributes<HTMLElement> {
  title?: string;
  semesterLabel?: string;
  semesterOpen?: boolean;
  /** Hide Add Subject (EmptySubjects). */
  hideAddSubject?: boolean;
  /** Module pages keep semester in overline only (DEC-067). */
  hideSemester?: boolean;
  /** Custom semester control (e.g. SemesterSwitcher); replaces default picker. */
  semesterSlot?: React.ReactNode;
  /** Show menu IconOnly for tablet/mobile drawer. */
  showMenuButton?: boolean;
  /** Refresh notifications list after an activity is logged. */
  notificationsRefreshKey?: number;
  onSemesterClick?: () => void;
  onAddSubject?: () => void;
  onMenuClick?: () => void;
  /** Override search open (defaults to command palette event). */
  onSearchClick?: () => void;
  hideSearch?: boolean;
}

/**
 * Shell top bar — edit title/actions per page; parent owns semester popover.
 */
// WHAT: Header above main content. SCREEN: Title, notifications, streak, theme, semester, Add Subject. RISK: Low
export function TopBar({
  className,
  title = "Dashboard",
  semesterLabel = "1st Semester AY 2026–2027",
  semesterOpen = false,
  hideAddSubject = false,
  hideSemester = false,
  semesterSlot,
  showMenuButton = false,
  notificationsRefreshKey = 0,
  onSemesterClick,
  onAddSubject,
  onMenuClick,
  onSearchClick,
  hideSearch = false,
  ...props
}: TopBarProps) {
  return (
    <header
      data-slot="gs-top-bar"
      className={cn(
        "relative flex w-full min-w-0 shrink-0 items-center gap-space-2 overflow-hidden",
        "border-b border-border-default bg-bg-elevated",
        "h-14 px-space-3 sm:h-16 sm:gap-space-3 sm:px-space-6 lg:px-space-8",
        /* Thin gold accent under top bar */
        "after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-brand-gold",
        className,
      )}
      {...props}
    >
      {/* WHAT: Left — menu + title. Title yields space; never paints over actions. */}
      <div className="flex min-w-0 flex-1 items-center gap-space-2 overflow-hidden sm:gap-space-3">
        {showMenuButton ? (
          <Button
            variant="IconOnly"
            size="md"
            aria-label="Open navigation"
            data-slot="gs-top-bar-menu"
            onClick={onMenuClick}
            className="shrink-0"
          >
            <Menu className="size-6" strokeWidth={2} />
          </Button>
        ) : null}
        <h1 className="min-w-0 flex-1 truncate text-[1.25rem] leading-8 font-bold text-text-primary sm:text-2xl sm:leading-8">
          {title}
        </h1>
      </div>

      {/* WHAT: Right actions — no wrap/overlap; scroll sideways if the row is too tight. */}
      <div
        data-slot="gs-top-bar-actions"
        className={cn(
          /* Cap width so title always keeps room — actions scroll instead of overlapping. */
          "flex max-w-[55%] shrink-0 items-center gap-space-1 overflow-x-auto overscroll-x-contain",
          "sm:max-w-[min(70%,28rem)] sm:gap-space-2 lg:max-w-none",
          "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        )}
      >
        {!hideSearch ? (
          <Button
            variant="IconOnly"
            size="md"
            aria-label="Search (Ctrl+K)"
            title="Search (Ctrl+K)"
            data-slot="gs-top-bar-search"
            onClick={() =>
              onSearchClick ? onSearchClick() : openCommandPalette()
            }
            className="shrink-0"
          >
            <Search className="size-6" strokeWidth={2} />
          </Button>
        ) : null}
        <NotificationsMenu
          refreshKey={notificationsRefreshKey}
          className="shrink-0"
        />
        {/* WHAT: Phone — streak + days instead of theme; sm+ keeps both. */}
        <StreakBadge compactOnMobile className="inline-flex shrink-0" />
        <ThemeToggle className="hidden shrink-0 sm:inline-flex" />
        {!hideSemester ? (
          semesterSlot ? (
            <div className="shrink-0">{semesterSlot}</div>
          ) : (
            <SemesterPicker
              label={semesterLabel}
              open={semesterOpen}
              iconOnly
              onClick={onSemesterClick}
              className="shrink-0"
            />
          )
        ) : null}
        {!hideAddSubject ? (
          <Button
            variant="Primary"
            size="md"
            onClick={onAddSubject}
            className="hidden shrink-0 md:inline-flex"
          >
            <Plus className="size-5" aria-hidden />
            Add Subject
          </Button>
        ) : null}
      </div>
    </header>
  );
}
