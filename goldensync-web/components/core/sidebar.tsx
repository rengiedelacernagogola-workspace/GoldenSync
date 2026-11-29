"use client"; // WHAT: Browser-only sidebar (collapse / drawer close). RISK: Medium

/**
 * Sidebar — app shell nav (Figma `21:485`, UI-022).
 * Flows: shell collapse / drawer close / subject switch / module jump.
 * Proto: subjectSelected gates module items (Home + Add Subject stay on).
 * Edit nav order in MODULE_ITEMS; visuals on NavItem / SubjectSwitcher.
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

// WHAT: List of subject modules in the sidebar. EDIT: Reorder or relabel here; icons from lucide-react. RISK: Low
const MODULE_ITEMS: {
  id: SidebarActiveId;
  label: string;
  icon: React.ReactNode;
}[] = [
  { id: "overview", label: "Overview", icon: <BookOpen /> },
  { id: "outcomes", label: "Outcomes", icon: <Target /> },
  {
    id: "checklist-plan",
    label: "Checklist Plan",
    icon: <SquareCheck />,
  },
  { id: "notes", label: "Notes", icon: <StickyNote /> },
  { id: "faculty", label: "College Faculty", icon: <Users /> },
  { id: "grade-calculator", label: "Grade Calculator", icon: <Calculator /> },
  { id: "export", label: "Export", icon: <Download /> },
  { id: "my-schedule", label: "My Schedule", icon: <CalendarClock /> },
  { id: "calculator", label: "Grading System", icon: <TableProperties /> },
];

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
  // RULE: proto/subjectSelected false → disable modules (not Home / Add Subject)
  // HOW: No subject picked yet → grey out module links (user must pick subject first).
  const modulesDisabled = !subjectSelected;

  const toggleLabel =
    variant === "Expanded"
      ? "Collapse sidebar"
      : variant === "Collapsed"
        ? "Expand sidebar"
        : "Close navigation";

  return (
    <aside
      data-slot="gs-sidebar"
      data-variant={variant}
      className={cn(
        "relative flex flex-col gap-space-4 overflow-hidden bg-bg-elevated",
        "text-ui antialiased",
        /* WHAT: Drawer is fluid under --gs-drawer-max; desktop stays fixed w-56 / w-14. RISK: Low */
        isDrawer
          ? "h-full w-full max-w-[min(100%,var(--gs-drawer-max))] items-stretch p-space-4"
          : collapsed
            ? "h-full w-14 items-center border-r border-border-subtle px-space-2 py-space-3"
            : "h-full w-56 items-stretch border-r border-border-subtle px-space-4 py-space-3",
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
            ? "h-auto flex-col items-center justify-center"
            : "h-8 items-center justify-start",
        )}
      >
        <BrandLogo size={20} className="size-5" />
        {!collapsed ? (
          <BrandWordmark className="text-ui antialiased whitespace-nowrap" />
        ) : null}
        <Button
          variant="IconOnly"
          size="md"
          aria-label={toggleLabel}
          className={cn(
            collapsed
              ? "relative"
              : "absolute top-1/2 right-0 -translate-y-1/2",
          )}
          onClick={isDrawer ? onCloseDrawer : onToggleCollapse}
        >
          {variant === "Expanded" ? (
            <PanelLeftClose className="size-5" aria-hidden />
          ) : variant === "Collapsed" ? (
            <PanelLeftOpen className="size-5" aria-hidden />
          ) : (
            <X className="size-5" aria-hidden />
          )}
        </Button>
      </div>

      {/* Nav list */}
      <nav
        data-slot="gs-sidebar-nav"
        className={cn(
          "flex min-h-0 w-full flex-1 flex-col justify-between overflow-x-clip overflow-y-auto",
          collapsed ? "items-center" : "items-stretch",
        )}
      >
        <NavItem
          label="Home"
          icon={<LayoutDashboard />}
          collapsed={collapsed}
          active={activeId === "home"}
          className={collapsed ? undefined : "w-full"}
          onClick={() => onNav?.("home")}
        />
        <SubjectSwitcher
          code={subjectCode}
          title={subjectTitle}
          collapsed={collapsed}
          open={switcherOpen}
          /* Parent omits onSwitcherClick when the list must stay closed. */
          disabled={!onSwitcherClick && !switcherOpen}
          className={collapsed ? undefined : "w-full"}
          onClick={onSwitcherClick}
        />
        {MODULE_ITEMS.map((item) => (
          <NavItem
            key={item.id}
            label={item.label}
            icon={item.icon}
            collapsed={collapsed}
            active={activeId === item.id}
            /* My Schedule is account-scoped — do not require a selected subject. */
            disabled={item.id === "my-schedule" ? false : modulesDisabled}
            className={collapsed ? undefined : "w-full"}
            onClick={() => onNav?.(item.id)}
          />
        ))}
      </nav>

      <div aria-hidden className="h-px w-full shrink-0" />

      <div
        data-slot="gs-sidebar-bottom"
        className={cn(
          "flex w-full shrink-0 flex-col gap-space-1 border-t border-border-subtle pt-space-2",
          collapsed ? "items-center" : "items-stretch",
        )}
      >
        <NavItem
          label="Account"
          icon={<User />}
          collapsed={collapsed}
          active={activeId === "account"}
          className={collapsed ? undefined : "w-full"}
          onClick={() => onNav?.("account")}
        />
        <NavItem
          label="Log out"
          icon={<LogOut />}
          collapsed={collapsed}
          active={activeId === "logout"}
          className={collapsed ? undefined : "w-full"}
          onClick={() => onNav?.("logout")}
        />
      </div>
    </aside>
  );
}
