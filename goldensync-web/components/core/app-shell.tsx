"use client"; // WHAT: This file runs in the browser (hooks, click handlers). KEEP: Must stay first line. RISK: Medium

/**
 * AppShell — authenticated layout (Figma P2 Dashboard shell, UI-051).
 * FLOW: Sidebar Expanded|Collapsed (md+) + TopBar + main. MobileDrawer is separate.
 * RULE: Expanded 240 / Collapsed 64 (Figma); ambient bg on outer.
 * Subject switcher lists live subjects and navigates to the same module on select.
 * Semester switcher lives in TopBar (beside Add Subject) on every screen.
 */

import * as React from "react";

import {
  Sidebar,
  type SidebarActiveId,
  type SidebarVariant,
} from "@/components/core/sidebar";
import { SubjectSwitcherPopover } from "@/components/core/subject-switcher-popover";
import { TopBar, type TopBarProps } from "@/components/core/top-bar";
import { SemesterSwitcher } from "@/components/features/semester/semester-switcher";
import { useSubjectSwitcherControls } from "@/hooks/use-subject-switcher";
import { openAddSubjectModal } from "@/lib/events/app-events";
import { cn } from "@/lib/utils";

// WHAT: Settings passed into AppShell from each page. EDIT: Optional props change sidebar, subject line, top bar. RISK: Medium
export interface AppShellProps extends React.HTMLAttributes<HTMLDivElement> {
  sidebarVariant?: Exclude<SidebarVariant, "Drawer">;
  subjectSelected?: boolean;
  activeId?: SidebarActiveId;
  /** Current subject id for the switcher checkmark. */
  activeSubjectId?: string | null;
  subjectCode?: string;
  subjectTitle?: string;
  /** Override internal open state (rare). Prefer leaving unset. */
  switcherOpen?: boolean;
  topBar?: TopBarProps;
  onToggleCollapse?: () => void;
  onNav?: (id: SidebarActiveId) => void;
  onSwitcherClick?: () => void;
  /** When false, switcher trigger stays disabled (e.g. empty dashboard). */
  switcherEnabled?: boolean;
}

/**
 * Desktop shell — wrap page body as children; pair MobileDrawer on small screens.
 */
// WHAT: Main logged-in frame — sidebar + top bar + scrollable main. SCREEN: Dashboard chrome around page content. HOW: Subject switcher hook drives popover. RISK: Medium
export function AppShell({
  className,
  children,
  sidebarVariant = "Expanded",
  subjectSelected = true,
  activeId = "home",
  activeSubjectId = null,
  subjectCode,
  subjectTitle,
  switcherOpen: switcherOpenProp,
  topBar,
  onToggleCollapse,
  onNav,
  onSwitcherClick: onSwitcherClickProp,
  switcherEnabled = true,
  ...props
}: AppShellProps) {
  // HOW: Hook loads subject list and open/close for the switcher popover.
  // Empty: trigger shows name only; click opens popover with error hint.
  const switcher = useSubjectSwitcherControls({
    activeId,
    enabled: switcherEnabled,
  });

  const switcherOpen = switcherOpenProp ?? switcher.switcherOpen;
  const onSwitcherClick = onSwitcherClickProp ?? switcher.onSwitcherClick;
  const displayCode =
    subjectCode ?? (switcher.empty ? "Subject Switcher" : undefined);
  const displayTitle = subjectTitle ?? (switcher.empty ? "" : undefined);

  function handleNav(id: SidebarActiveId) {
    if (id === "add-subject") {
      if (topBar?.onAddSubject) {
        topBar.onAddSubject();
      } else {
        openAddSubjectModal();
      }
      return;
    }
    onNav?.(id);
  }

  // SCREEN: Outer flex row — sidebar left, content + top bar right.
  return (
    <div
      data-slot="gs-app-shell"
      data-sidebar={sidebarVariant}
      className={cn(
        "bg-ambient relative flex h-dvh max-h-dvh w-full min-w-0 items-stretch overflow-hidden bg-bg-base",
        className,
      )}
      {...props}
    >
      {/* WHAT: Left nav — hidden on small screens (md:flex). HOW: Collapsed vs Expanded width from variant. */}
      <Sidebar
        variant={sidebarVariant}
        subjectSelected={subjectSelected}
        activeId={activeId}
        subjectCode={displayCode}
        subjectTitle={displayTitle}
        switcherOpen={switcherOpen}
        onToggleCollapse={onToggleCollapse}
        onNav={handleNav}
        onSwitcherClick={onSwitcherClick}
        className="hidden h-full shrink-0 md:flex"
      />

      {/* WHAT: Subject list popover when switcher is open (desktop only). SCREEN: Floating panel beside sidebar. */}
      {switcherOpen ? (
        <div className="absolute top-[120px] left-4 z-30 hidden md:block">
          <SubjectSwitcherPopover
            items={switcher.items}
            activeId={activeSubjectId}
            empty={switcher.empty || switcher.items.length === 0}
            emptyLabel={switcher.emptyLabel}
            onSubjectSelect={(id) => switcher.onSubjectSelect(String(id))}
          />
        </div>
      ) : null}

      {/* WHAT: Right column — top bar + scrollable page body. */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <TopBar
          {...topBar}
          hideSemester={topBar?.hideSemester ?? false}
          semesterSlot={
            topBar?.semesterSlot ?? (
              <SemesterSwitcher
                listPlacement="bottom"
                /* Phone: icon tile only — no wide label that crowds search/bell/streak. */
                triggerClassName="size-11 w-11 min-w-11 sm:h-11 sm:w-[min(220px,36vw)] sm:min-w-0 md:w-[280px]"
              />
            )
          }
          /* Menu button only below md — drawer owns nav on phone */
          showMenuButton
          className={cn(
            "z-20 shrink-0 bg-bg-base/80 backdrop-blur-md [&_[data-slot=gs-top-bar-menu]]:md:hidden",
            topBar?.className,
          )}
        />
        {/* SCREEN: Page-specific content (dashboard, modules) scrolls here. EDIT: padding/gap classes. RISK: Low */}
        <main
          data-slot="gs-app-shell-main"
          className="flex min-h-0 min-w-0 flex-1 flex-col gap-space-8 overflow-x-hidden overflow-y-auto px-space-3 pt-space-4 pb-space-10 sm:gap-space-10 sm:px-space-6 sm:pt-space-6 sm:pb-space-12 lg:gap-space-12 lg:px-space-8"
        >
          {/* WHAT: Centered fluid content column — grows with viewport up to --gs-content-max. HOW: mx-auto + w-full. EDIT: --gs-content-max in globals.css. RISK: Low */}
          <div
            data-slot="gs-content-column"
            className="mx-auto flex w-full min-w-0 max-w-[var(--gs-content-max)] flex-1 flex-col gap-space-8 sm:gap-space-10 lg:gap-space-12"
          >
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
