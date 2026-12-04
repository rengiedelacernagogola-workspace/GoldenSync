"use client";

// WHAT: Slide-over sidebar on small screens when user taps menu in top bar.
// SCREEN: md:hidden — desktop uses expanded/collapsed sidebar in AppShell.
// HOW: Backdrop dismiss + same onNav as desktop; subject popover overlays drawer.

/**
 * MobileDrawer — full-height nav sheet (Figma Drawer M `101:10669`, UI-052).
 * FLOW: TopBar menu → Backdrop + Sidebar Drawer. Close X / Backdrop dismiss.
 * Subject switcher uses the same live list + navigate-on-select as AppShell.
 */

import * as React from "react";

import { Backdrop } from "@/components/core/backdrop";
import {
  Sidebar,
  type SidebarActiveId,
} from "@/components/core/sidebar";
import { SubjectSwitcherPopover } from "@/components/core/subject-switcher-popover";
import { useSubjectSwitcherControls } from "@/hooks/use-subject-switcher";
import { openAddSubjectModal } from "@/lib/events/app-events";
import { cn } from "@/lib/utils";

export interface MobileDrawerProps {
  open?: boolean;
  subjectSelected?: boolean;
  activeId?: SidebarActiveId;
  activeSubjectId?: string | null;
  subjectCode?: string;
  subjectTitle?: string;
  switcherOpen?: boolean;
  onClose?: () => void;
  onNav?: (id: SidebarActiveId) => void;
  onSwitcherClick?: () => void;
  switcherEnabled?: boolean;
  className?: string;
}

/**
 * Mobile/tablet nav overlay — render beside AppShell; open from TopBar menu.
 */
export function MobileDrawer({
  open = false,
  subjectSelected = true,
  activeId = "home",
  activeSubjectId = null,
  subjectCode,
  subjectTitle,
  switcherOpen: switcherOpenProp,
  onClose,
  onNav,
  onSwitcherClick: onSwitcherClickProp,
  switcherEnabled = true,
  className,
}: MobileDrawerProps) {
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

  if (!open) return null;

  return (
    <div
      data-slot="gs-mobile-drawer"
      className={cn("fixed inset-0 z-50 md:hidden", className)}
    >
      <Backdrop onDismiss={onClose} className="z-50" />
      <Sidebar
        variant="Drawer"
        subjectSelected={subjectSelected}
        activeId={activeId}
        subjectCode={displayCode}
        subjectTitle={displayTitle}
        switcherOpen={switcherOpen}
        onCloseDrawer={onClose}
        onNav={(id) => {
          /* Navigate first; defer close so soft nav is not cancelled by unmount. */
          if (id === "add-subject") {
            openAddSubjectModal();
            window.setTimeout(() => onClose?.(), 0);
            return;
          }
          onNav?.(id);
          window.setTimeout(() => onClose?.(), 0);
        }}
        onSwitcherClick={onSwitcherClick}
        onSwitcherMouseEnter={switcher.onSwitcherMouseEnter}
        onSwitcherMouseLeave={switcher.onSwitcherMouseLeave}
        className={cn(
          /* WHAT: Drawer fills the phone width up to Figma 375 cap and respects notch/safe areas. EDIT: --gs-drawer-max. RISK: Low */
          "gs-safe-drawer absolute inset-y-0 left-0 z-50 h-full w-full max-w-[min(100%,var(--gs-drawer-max))]",
          "gs-overlay-in",
        )}
      />
      {switcherOpen ? (
        <div
          className="absolute top-[120px] left-4 z-[60] max-w-[calc(100%-2rem)]"
          onMouseEnter={switcher.onSwitcherMouseEnter}
          onMouseLeave={switcher.onSwitcherMouseLeave}
        >
          <SubjectSwitcherPopover
            items={switcher.items}
            activeId={resolvedActiveSubjectId}
            empty={switcher.empty || switcher.items.length === 0}
            emptyLabel={switcher.emptyLabel}
            onSubjectSelect={(id) => {
              switcher.onSubjectSelect(String(id));
              window.setTimeout(() => onClose?.(), 0);
            }}
          />
        </div>
      ) : null}
    </div>
  );
}
