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
        "relative flex h-14 w-full min-w-0 shrink-0 items-center justify-between gap-space-2",
        "px-space-3 sm:h-16 sm:gap-space-4 sm:px-space-6 lg:px-space-8",
        className,
      )}
      {...props}
    >
      {/* WHAT: Left side — hamburger (mobile) + page title. */}
      <div className="flex min-w-0 flex-1 items-center gap-space-2 sm:gap-space-3">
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
        <h1 className="truncate text-heading-xl text-text-primary sm:text-display-sm md:text-display-md">
          {title}
        </h1>
      </div>

      {/* WHAT: Right side — actions and semester controls. SCREEN: Icons and Add Subject button. */}
      {/* WHAT: Tight gaps on phone so menu + streak + semester fit ~320px. */}
      <div className="flex min-w-0 shrink-0 items-center gap-space-1 sm:gap-space-3">
        {!hideSearch ? (
          <Button
            variant="IconOnly"
            size="md"
            aria-label="Search (Ctrl+K)"
            title="Search (Ctrl+K)"
            data-slot="gs-top-bar-search"
            onClick={() => (onSearchClick ? onSearchClick() : openCommandPalette())}
            className="shrink-0"
          >
            <Search className="size-6" strokeWidth={2} />
          </Button>
        ) : null}
        <NotificationsMenu refreshKey={notificationsRefreshKey} />
        {/* WHAT: Study streak — phone uses compact digit; desktop keeps full label. */}
        <StreakBadge compactOnMobile className="shrink-0" />
        <ThemeToggle />
        {!hideSemester ? (
          semesterSlot ? (
            // WHAT: No max-width clamp — phone picker is icon-sized via SemesterPicker.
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
            className="hidden md:inline-flex"
          >
            <Plus className="size-5" aria-hidden />
            Add Subject
          </Button>
        ) : null}
      </div>
    </header>
  );
}
