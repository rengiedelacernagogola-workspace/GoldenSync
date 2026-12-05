"use client";

// WHAT: Phone-only floating glass bottom nav (Instagram-style dock).
// HOW: Icon-only horizontal scroll; Subject Switcher + Settings menus open upward.
// SCREEN: md:hidden — desktop keeps the left Sidebar. RISK: Medium — primary phone nav.

import {
  BookMarked,
  BookOpen,
  CalendarCheck,
  CalendarClock,
  Calculator,
  LayoutDashboard,
  LogOut,
  Settings,
  SquareCheck,
  StickyNote,
  TableProperties,
  Target,
  User,
  Users,
} from "lucide-react";
import * as React from "react";

import { Menu } from "@/components/core/menu";
import { SubjectSwitcherPopover } from "@/components/core/subject-switcher-popover";
import type { SidebarActiveId } from "@/components/core/sidebar";
import { useSubjectSwitcherControls } from "@/hooks/use-subject-switcher";
import { openAddSubjectModal } from "@/lib/events/app-events";
import { cn } from "@/lib/utils";

export interface MobileBottomDockProps {
  subjectSelected?: boolean;
  activeId?: SidebarActiveId;
  activeSubjectId?: string | null;
  subjectCode?: string;
  subjectTitle?: string;
  switcherOpen?: boolean;
  onNav?: (id: SidebarActiveId) => void;
  onSwitcherClick?: () => void;
  switcherEnabled?: boolean;
  className?: string;
}

type DockItem = {
  id: SidebarActiveId;
  label: string;
  icon: React.ReactNode;
};

/* WHAT: Same module order as desktop sidebar flat list. EDIT: Reorder icons here. RISK: Low */
const MODULE_ITEMS: DockItem[] = [
  { id: "overview", label: "Overview", icon: <BookOpen /> },
  { id: "outcomes", label: "Outcomes", icon: <Target /> },
  { id: "checklist-plan", label: "Checklist Plan", icon: <SquareCheck /> },
  { id: "notes", label: "Notes", icon: <StickyNote /> },
  { id: "faculty", label: "College Faculty", icon: <Users /> },
  { id: "grade-calculator", label: "Grade Calculator", icon: <Calculator /> },
  { id: "attendance", label: "Attendance", icon: <CalendarCheck /> },
  { id: "my-schedule", label: "My Schedule", icon: <CalendarClock /> },
  { id: "calculator", label: "Grading System", icon: <TableProperties /> },
];

function isModuleDisabled(
  id: SidebarActiveId,
  modulesDisabled: boolean,
): boolean {
  return id === "my-schedule" || id === "attendance" ? false : modulesDisabled;
}

function DockButton({
  label,
  icon,
  active,
  disabled,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-current={active ? "page" : undefined}
      aria-disabled={disabled || undefined}
      disabled={disabled}
      data-active={active ? "true" : undefined}
      onClick={onClick}
      className={cn(
        /* WHAT: Floating tile on the glass dock (float-in-float) — dark fill + light outline. RISK: Low */
        "gs-float-btn relative flex size-11 shrink-0 items-center justify-center rounded-[14px]",
        "border border-white/28 bg-[#2e3136] text-white",
        "outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-gold",
        /* WHAT: Hover — darker tint + stronger outline. RISK: Low */
        !disabled &&
          "hover:border-white/45 hover:bg-[#1a1c1f] hover:text-white",
        active &&
          !disabled &&
          "border-white/40 bg-[#3a3e44] text-white",
        disabled && "pointer-events-none opacity-40 shadow-none",
        /* WHAT: Strong bright icons (+2 vs size-5), no glow. RISK: Low */
        "[&_svg]:size-7 [&_svg]:shrink-0 [&_svg]:stroke-[2.25]",
      )}
    >
      {icon}
    </button>
  );
}

function SettingsMenuItem({
  label,
  icon,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={cn(
        "gs-float-btn flex w-full items-center gap-2 rounded-[14px] px-3 py-2.5 text-left text-sm text-white",
        "border border-white/28 bg-[#2e3136]",
        "hover:border-white/45 hover:bg-[#1a1c1f] hover:text-white",
        "[&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:stroke-[2.25]",
      )}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

/** Always-on phone dock — replaces the old hamburger drawer. */
export function MobileBottomDock({
  subjectSelected = true,
  activeId = "home",
  activeSubjectId = null,
  subjectCode,
  switcherOpen: switcherOpenProp,
  onNav,
  onSwitcherClick: onSwitcherClickProp,
  switcherEnabled = true,
  className,
}: MobileBottomDockProps) {
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const switcher = useSubjectSwitcherControls({
    activeId,
    enabled: switcherEnabled,
  });

  const switcherOpen = switcherOpenProp ?? switcher.switcherOpen;
  const onSwitcherClick = onSwitcherClickProp ?? switcher.onSwitcherClick;
  const displayCode =
    subjectCode ?? (switcher.empty ? "Subject Switcher" : undefined);
  const resolvedActiveSubjectId =
    activeSubjectId ??
    (displayCode
      ? (switcher.items.find((i) => i.code === displayCode)?.id ?? null)
      : null);

  const modulesDisabled = !subjectSelected;

  function handleNav(id: SidebarActiveId) {
    setSettingsOpen(false);
    if (id === "add-subject") {
      openAddSubjectModal();
      return;
    }
    onNav?.(id);
  }

  function toggleSettings() {
    setSettingsOpen((open) => !open);
  }

  return (
    <nav
      data-slot="gs-mobile-bottom-dock"
      aria-label="Main navigation"
      className={cn(
        /* WHAT: Lifted off the bottom so the page ambient shows under the floating dock. RISK: Low */
        "pointer-events-none fixed inset-x-0 z-50 flex justify-center md:hidden",
        "bottom-[calc(1.25rem+env(safe-area-inset-bottom,0px))]",
        "px-space-4",
        className,
      )}
    >
      {/* WHAT: Floating glass pill — page scrolls visibly in the gap beneath. RISK: Low */}
      <div
        className={cn(
          "pointer-events-auto gs-glass gs-glass-overlay relative flex max-w-full items-center",
          "rounded-full border border-white/15 px-2 py-1.5",
          "shadow-[0_10px_32px_rgba(0,0,0,0.5),0_0_0_1px_rgba(255,255,255,0.06)]",
        )}
      >
        <div
          className={cn(
            /* WHAT: Gap so each float tile reads as its own chip on the dock. RISK: Low */
            "flex max-w-[min(100vw-2rem,28rem)] items-center gap-1.5 overflow-x-auto overscroll-x-contain px-0.5",
            "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          )}
        >
          <DockButton
            label="Home"
            icon={<LayoutDashboard />}
            active={activeId === "home"}
            onClick={() => handleNav("home")}
          />

          {/* WHAT: Subject Switcher — icon only; popover opens above the dock. RISK: Low */}
          <div className="relative shrink-0">
            <DockButton
              label={
                displayCode?.trim()
                  ? `Subject: ${displayCode}`
                  : "Subject Switcher"
              }
              icon={<BookMarked />}
              active={switcherOpen}
              disabled={!onSwitcherClick && !switcherOpen}
              onClick={() => {
                setSettingsOpen(false);
                onSwitcherClick?.();
              }}
            />
            {switcherOpen ? (
              <div className="absolute bottom-[calc(100%+0.5rem)] left-1/2 z-[60] -translate-x-1/2">
                <SubjectSwitcherPopover
                  items={switcher.items}
                  activeId={resolvedActiveSubjectId}
                  empty={switcher.empty || switcher.items.length === 0}
                  emptyLabel={switcher.emptyLabel}
                  onSubjectSelect={(id) => {
                    switcher.onSubjectSelect(String(id));
                  }}
                />
              </div>
            ) : null}
          </div>

          {MODULE_ITEMS.map((item) => (
            <DockButton
              key={item.id}
              label={item.label}
              icon={item.icon}
              active={activeId === item.id}
              disabled={isModuleDisabled(item.id, modulesDisabled)}
              onClick={() => handleNav(item.id)}
            />
          ))}

          {/* WHAT: Settings replaces Account+Logout icons; menu holds Account + Log out. RISK: Low */}
          <div className="relative shrink-0">
            <DockButton
              label="Settings"
              icon={<Settings />}
              active={settingsOpen || activeId === "account"}
              onClick={toggleSettings}
            />
            {settingsOpen ? (
              <div className="absolute right-0 bottom-[calc(100%+0.5rem)] z-[60] min-w-[10.5rem]">
                <Menu
                  aria-label="Account settings"
                  variant="surface"
                  className="max-h-none gap-0.5 p-1.5"
                >
                  <SettingsMenuItem
                    label="Account"
                    icon={<User />}
                    onClick={() => handleNav("account")}
                  />
                  <SettingsMenuItem
                    label="Log out"
                    icon={<LogOut />}
                    onClick={() => handleNav("logout")}
                  />
                </Menu>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </nav>
  );
}
