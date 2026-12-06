"use client"; // WHAT: This file runs in the browser (hooks, click handlers). KEEP: Must stay first line. RISK: Medium

/**
 * AppShell — authenticated layout (Figma P2 Dashboard shell, UI-051).
 * FLOW: Sidebar Expanded|Collapsed (md+) + TopBar + main. MobileBottomDock is separate (phone).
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
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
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
  /** When true, content uses the full screen width (no --gs-content-max cap). Default false. */
  fullWidth?: boolean;
}

/**
 * Desktop shell — wrap page body as children; pair MobileBottomDock on small screens.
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
  fullWidth = false,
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
  const resolvedActiveSubjectId =
    activeSubjectId ??
    (displayCode
      ? (switcher.items.find((i) => i.code === displayCode)?.id ?? null)
      : null);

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

  // WHAT: Outer flex row holding the floating sidebar (left) and floating top bar + scrollable page (right).
  // HOW: p-space-3 / sm:p-space-4 adds screen-edge breathing room so both bars float over the green background.
  // SCREEN: Sidebar and top header look like rounded floating glass islands instead of touching the screen edges.
  // EDIT: Change p-space-3 / sm:p-space-4 or gap-space-3 / sm:gap-space-4 to adjust outer spacing. RISK: Low
  // SCREEN: Outer flex row — padded floating sidebar left, floating top bar + scrollable content right.
  return (
    <SidebarProvider
      open={sidebarVariant === "Expanded"}
      onOpenChange={() => onToggleCollapse?.()}
      data-slot="gs-app-shell"
      data-sidebar={sidebarVariant}
      className={cn(
        "bg-ambient gs-safe-shell relative flex h-dvh max-h-dvh w-full min-w-0 items-stretch gap-space-3 overflow-hidden bg-bg-base sm:gap-space-4",
        className,
      )}
      {...props}
    >
      {/* WHAT: Left nav + hover subject popover share group/sidebar so hovering the popover keeps sidebar nav items non-gold. */}
      <div className="group/sidebar relative hidden h-full shrink-0 md:flex">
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
          onSwitcherMouseEnter={switcher.onSwitcherMouseEnter}
          onSwitcherMouseLeave={switcher.onSwitcherMouseLeave}
          className="h-full shrink-0"
        />

        {/* WHAT: Subject list popover when switcher is open (desktop only). SCREEN: Floating panel beside sidebar. */}
        {switcherOpen ? (
          <div
            className="absolute top-[136px] left-6 z-30"
            onMouseEnter={switcher.onSwitcherMouseEnter}
            onMouseLeave={switcher.onSwitcherMouseLeave}
          >
            <SubjectSwitcherPopover
              items={switcher.items}
              activeId={resolvedActiveSubjectId}
              empty={switcher.empty || switcher.items.length === 0}
              emptyLabel={switcher.emptyLabel}
              onSubjectSelect={(id) => switcher.onSubjectSelect(String(id))}
            />
          </div>
        ) : null}
      </div>

      {/* WHAT: Right column — floating top bar + scrollable page body. */}
      <SidebarInset className="gap-space-3 overflow-hidden sm:gap-space-4">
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
          /* Phone uses bottom dock — hide hamburger menu. */
          showMenuButton={false}
          className={cn("z-20 shrink-0", topBar?.className)}
        />
        {/* SCREEN: Page-specific content (dashboard, modules) scrolls here. EDIT: padding/gap classes. RISK: Low */}
        {/* WHAT: Extra bottom padding on phone so content clears the floating dock. RISK: Low */}
        <main
          id="main-content"
          tabIndex={-1}
          data-slot="gs-app-shell-main"
          className="flex min-h-0 min-w-0 flex-1 flex-col gap-space-8 overflow-x-hidden overflow-y-auto overscroll-y-contain px-space-1 pt-space-2 pb-[calc(7.25rem+env(safe-area-inset-bottom,0px))] outline-none sm:gap-space-10 sm:px-space-2 sm:pt-space-2 md:pb-space-12 lg:gap-space-12 lg:px-space-4"
        >
          {/* WHAT: Centered fluid content column — grows with viewport up to --gs-content-max, or the full screen when fullWidth is set. HOW: mx-auto + w-full. EDIT: --gs-content-max in globals.css. RISK: Low */}
          <div
            data-slot="gs-content-column"
            className={cn(
              "mx-auto flex w-full min-w-0 flex-1 flex-col gap-space-8 sm:gap-space-10 lg:gap-space-12",
              fullWidth ? "max-w-none" : "max-w-[var(--gs-content-max)]",
            )}
          >
            {children}
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
