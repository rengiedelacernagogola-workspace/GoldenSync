"use client"; // WHAT: Browser-only sidebar (collapse / drawer close). RISK: Medium

/**
 * Sidebar — app shell nav (Figma `21:485`, UI-022).
 * Flows: shell collapse / drawer close / subject switch / module jump.
 * Proto: subjectSelected gates module items (Home + Add Subject stay on).
 * Edit nav order in MODULE_GROUPS; visuals on NavItem / SubjectSwitcher.
 * Drawer (phone): Messenger-style section headers + grouped related functions.
 */

import {
  BookOpen,
  CalendarClock,
  Calculator,
  Download,
  LayoutDashboard,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  SquareCheck,
  StickyNote,
  TableProperties,
  Target,
  User,
  Users,
  X,
} from "lucide-react";
import * as React from "react";

import { BrandLogo } from "@/components/brand/brand-logo";
import { BrandWordmark } from "@/components/brand/brand-wordmark";
import { Button } from "@/components/core/button";
import { NavItem } from "@/components/core/nav-item";
import {
  SUBJECT_SWITCHER_NAME,
  SubjectSwitcher,
} from "@/components/core/subject-switcher";
import { cn } from "@/lib/utils";

// WHAT: Three layouts — full width, icon-only, or mobile drawer. EDIT: Add variant only with design approval. RISK: Medium
export type SidebarVariant = "Expanded" | "Collapsed" | "Drawer";

// WHAT: IDs for each nav target; parent uses these for routing/highlight. KEEP: Must match app routes. RISK: Medium
export type SidebarActiveId =
  | "home"
  | "overview"
  | "outcomes"
  | "checklist-plan"
  /** @deprecated Prefer checklist-plan — kept for legacy pathForNav. */
  | "plan"
  | "notes"
  | "policies"
  | "faculty"
  | "grade-calculator"
  /** @deprecated Prefer checklist-plan — kept for legacy pathForNav. */
  | "checklist"
  | "export"
  | "my-schedule"
  | "calculator"
  | "add-subject"
  | "account"
  | "logout";

export interface SidebarProps extends React.HTMLAttributes<HTMLElement> {
  variant?: SidebarVariant;
  /** When false, module nav (except Home / Add Subject) is disabled. */
  subjectSelected?: boolean;
  activeId?: SidebarActiveId;
  subjectCode?: string;
  subjectTitle?: string;
  switcherOpen?: boolean;
  onToggleCollapse?: () => void;
  onCloseDrawer?: () => void;
  onNav?: (id: SidebarActiveId) => void;
  onSwitcherClick?: () => void;
}

type ModuleNavItem = {
  id: SidebarActiveId;
  label: string;
  icon: React.ReactNode;
};

// WHAT: Subject + Tools module lists for drawer section headers. EDIT: Reorder/relabel here. RISK: Low
const SUBJECT_ITEMS: ModuleNavItem[] = [
  { id: "overview", label: "Overview", icon: <BookOpen /> },
  { id: "outcomes", label: "Outcomes", icon: <Target /> },
  {
    id: "checklist-plan",
    label: "Checklist Plan",
    icon: <SquareCheck />,
  },
  { id: "notes", label: "Notes", icon: <StickyNote /> },
];

const TOOLS_ITEMS: ModuleNavItem[] = [
  { id: "faculty", label: "College Faculty", icon: <Users /> },
  { id: "grade-calculator", label: "Grade Calculator", icon: <Calculator /> },
  { id: "calculator", label: "Grading System", icon: <TableProperties /> },
  { id: "my-schedule", label: "My Schedule", icon: <CalendarClock /> },
  { id: "export", label: "Export", icon: <Download /> },
];

/** Flat list for Expanded/Collapsed — preserve pre-group Figma order. */
const MODULE_ITEMS: ModuleNavItem[] = [
  ...SUBJECT_ITEMS,
  { id: "faculty", label: "College Faculty", icon: <Users /> },
  { id: "grade-calculator", label: "Grade Calculator", icon: <Calculator /> },
  { id: "export", label: "Export", icon: <Download /> },
  { id: "my-schedule", label: "My Schedule", icon: <CalendarClock /> },
  { id: "calculator", label: "Grading System", icon: <TableProperties /> },
];

const ACCOUNT_ITEMS: ModuleNavItem[] = [
  { id: "account", label: "Account", icon: <User /> },
  { id: "logout", label: "Log out", icon: <LogOut /> },
];

/** Muted section label — Drawer (phone) only. */
function DrawerSectionHeader({ children }: { children: React.ReactNode }) {
  return (
    <p
      data-slot="gs-sidebar-section-header"
      className="mt-space-3 mb-space-1 px-space-2 text-ui-sm font-medium text-sidebar-foreground/70"
    >
      {children}
    </p>
  );
}

function isModuleDisabled(
  id: SidebarActiveId,
  modulesDisabled: boolean,
): boolean {
  /* My Schedule is account-scoped — do not require a selected subject. */
  return id === "my-schedule" ? false : modulesDisabled;
}

/** Shell sidebar — Expanded | Collapsed | Drawer. Wire Proto from the app layout. */
// WHAT: Left navigation column. SCREEN: Logo, Home, subject switcher, modules, Account, Log out. HOW: onNav(id) tells parent which link was clicked. RISK: Medium
export function Sidebar({
  className,
  variant = "Expanded",
  subjectSelected = true,
  activeId = "home",
  subjectCode = SUBJECT_SWITCHER_NAME,
  subjectTitle = "",
  switcherOpen = false,
  onToggleCollapse,
  onCloseDrawer,
  onNav,
  onSwitcherClick,
  ...props
}: SidebarProps) {
  const collapsed = variant === "Collapsed";
  const isDrawer = variant === "Drawer";
  const density = isDrawer ? "drawer" : "default";
  // RULE: proto/subjectSelected false → disable modules (not Home / Add Subject)
  // HOW: No subject picked yet → grey out module links (user must pick subject first).
  const modulesDisabled = !subjectSelected;

  const toggleLabel =
    variant === "Expanded"
      ? "Collapse sidebar"
      : variant === "Collapsed"
        ? "Expand sidebar"
        : "Close navigation";

  const renderModuleItem = (item: ModuleNavItem) => (
    <NavItem
      key={item.id}
      label={item.label}
      icon={item.icon}
      collapsed={collapsed}
      density={density}
      active={activeId === item.id}
      disabled={isModuleDisabled(item.id, modulesDisabled)}
      className={collapsed ? undefined : "box-border w-full"}
      onClick={() => onNav?.(item.id)}
    />
  );

  return (
    <aside
      data-slot="gs-sidebar"
      data-variant={variant}
      className={cn(
        "relative flex flex-col gap-space-4 overflow-hidden bg-sidebar text-sidebar-foreground",
        "text-ui antialiased",
        /* WHAT: Drawer is fluid under --gs-drawer-max; desktop stays fixed w-56 / w-14. RISK: Low */
        isDrawer
          ? "h-full w-full max-w-[min(100%,var(--gs-drawer-max))] items-stretch p-space-4"
          : collapsed
            ? "h-full w-14 items-center border-r border-sidebar-border px-space-2 py-space-3"
            : "h-full w-56 items-stretch border-r border-sidebar-border px-space-4 py-space-3",
        className,
      )}
      {...props}
    >
      {/* Logo row — mark + dual-color wordmark (collapsed: mark + toggle stacked). */}
      <div
        data-slot="gs-sidebar-logo-row"
        className={cn(
          "relative flex w-full shrink-0 gap-space-2",
          collapsed
            ? "h-auto flex-col items-center justify-center gap-space-2"
            : "min-h-11 items-center justify-start",
        )}
      >
        <BrandLogo size={24} className="size-6" />
        {!collapsed ? (
          <BrandWordmark className="text-ui antialiased whitespace-nowrap" />
        ) : null}
        <Button
          variant="IconOnly"
          size="md"
          aria-label={toggleLabel}
          className={cn(
            "border-sidebar-border bg-sidebar-accent text-sidebar-foreground hover:border-sidebar-ring hover:bg-sidebar-accent hover:text-sidebar-foreground",
            collapsed
              ? "relative"
              : "absolute top-1/2 right-0 -translate-y-1/2",
          )}
          onClick={isDrawer ? onCloseDrawer : onToggleCollapse}
        >
          {variant === "Expanded" ? (
            <PanelLeftClose className="size-6" aria-hidden />
          ) : variant === "Collapsed" ? (
            <PanelLeftOpen className="size-6" aria-hidden />
          ) : (
            <X className="size-6" aria-hidden />
          )}
        </Button>
      </div>

      {/* Nav list — Drawer: grouped sections; Expanded/Collapsed: flat list. */}
      <nav
        data-slot="gs-sidebar-nav"
        className={cn(
          "flex min-h-0 w-full flex-1 flex-col overflow-x-clip overflow-y-auto",
          isDrawer ? "gap-0" : "justify-between",
          collapsed ? "items-center" : "items-stretch",
        )}
      >
        {isDrawer ? (
          <>
            {/* Unlabeled top: Home + Subject Switcher */}
            <div className="flex w-full flex-col">
              <NavItem
                label="Home"
                icon={<LayoutDashboard />}
                density="drawer"
                active={activeId === "home"}
                className="w-full"
                onClick={() => onNav?.("home")}
              />
              <SubjectSwitcher
                code={subjectCode}
                title={subjectTitle}
                open={switcherOpen}
                disabled={!onSwitcherClick && !switcherOpen}
                className="mt-space-1 w-full"
                onClick={onSwitcherClick}
              />
            </div>

            <DrawerSectionHeader>Subject</DrawerSectionHeader>
            <div className="flex w-full flex-col">
              {SUBJECT_ITEMS.map(renderModuleItem)}
            </div>

            <DrawerSectionHeader>Tools</DrawerSectionHeader>
            <div className="flex w-full flex-col">
              {TOOLS_ITEMS.map(renderModuleItem)}
            </div>

            <DrawerSectionHeader>Account</DrawerSectionHeader>
            <div className="flex w-full flex-col pb-space-2">
              {ACCOUNT_ITEMS.map((item) => (
                <NavItem
                  key={item.id}
                  label={item.label}
                  icon={item.icon}
                  density="drawer"
                  active={activeId === item.id}
                  className="w-full"
                  onClick={() => onNav?.(item.id)}
                />
              ))}
            </div>
          </>
        ) : (
          <>
            <div
              className={cn(
                "flex w-full flex-col",
                collapsed ? "items-center gap-space-1" : "items-stretch gap-space-1",
              )}
            >
              <NavItem
                label="Home"
                icon={<LayoutDashboard />}
                collapsed={collapsed}
                active={activeId === "home"}
                className={collapsed ? undefined : "box-border w-full"}
                onClick={() => onNav?.("home")}
              />
              <SubjectSwitcher
                code={subjectCode}
                title={subjectTitle}
                collapsed={collapsed}
                open={switcherOpen}
                /* Parent omits onSwitcherClick when the list must stay closed. */
                disabled={!onSwitcherClick && !switcherOpen}
                className={collapsed ? undefined : "box-border w-full"}
                onClick={onSwitcherClick}
              />
              {MODULE_ITEMS.map(renderModuleItem)}
            </div>

            <div aria-hidden className="h-px w-full shrink-0" />

            <div
              data-slot="gs-sidebar-bottom"
              className={cn(
                "flex w-full shrink-0 flex-col gap-space-1 border-t border-sidebar-border pt-space-2",
                collapsed ? "items-center" : "items-stretch",
              )}
            >
              {ACCOUNT_ITEMS.map((item) => (
                <NavItem
                  key={item.id}
                  label={item.label}
                  icon={item.icon}
                  collapsed={collapsed}
                  active={activeId === item.id}
                  className={collapsed ? undefined : "box-border w-full"}
                  onClick={() => onNav?.(item.id)}
                />
              ))}
            </div>
          </>
        )}
      </nav>
    </aside>
  );
}
