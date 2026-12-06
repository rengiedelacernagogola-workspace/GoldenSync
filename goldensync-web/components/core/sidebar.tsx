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
  CalendarCheck,
  CalendarClock,
  Calculator,
  LayoutDashboard,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  SquareCheck,
  StickyNote,
  TableProperties,
  Target,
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
import {
  Sidebar as SidebarRoot,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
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
  | "attendance"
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
  onSwitcherMouseEnter?: () => void;
  onSwitcherMouseLeave?: () => void;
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

// WHAT: Tools links shown under the Tools group in the mobile drawer (Attendance replaced Export).
// EDIT: Reorder/relabel tools here. RISK: Low.
const TOOLS_ITEMS: ModuleNavItem[] = [
  { id: "faculty", label: "College Faculty", icon: <Users /> },
  { id: "grade-calculator", label: "Grade Calculator", icon: <Calculator /> },
  { id: "calculator", label: "Grading System", icon: <TableProperties /> },
  { id: "my-schedule", label: "My Schedule", icon: <CalendarClock /> },
  { id: "attendance", label: "Attendance", icon: <CalendarCheck /> },
];

/** Flat list for Expanded/Collapsed — preserve pre-group Figma order (Attendance in Export slot). */
const MODULE_ITEMS: ModuleNavItem[] = [
  ...SUBJECT_ITEMS,
  { id: "faculty", label: "College Faculty", icon: <Users /> },
  { id: "grade-calculator", label: "Grade Calculator", icon: <Calculator /> },
  { id: "attendance", label: "Attendance", icon: <CalendarCheck /> },
  { id: "my-schedule", label: "My Schedule", icon: <CalendarClock /> },
  { id: "calculator", label: "Grading System", icon: <TableProperties /> },
];

const ACCOUNT_ITEMS: ModuleNavItem[] = [
  { id: "account", label: "Settings", icon: <Settings /> },
  { id: "logout", label: "Log out", icon: <LogOut /> },
];

// WHAT: Decides if a sidebar module should be greyed out when no subject is selected.
// HOW: Account-scoped pages (My Schedule, Attendance) stay enabled even without a subject. RISK: Low.
function isModuleDisabled(
  id: SidebarActiveId,
  modulesDisabled: boolean,
): boolean {
  /* My Schedule and Attendance are account-scoped — do not require a selected subject. */
  return id === "my-schedule" || id === "attendance" ? false : modulesDisabled;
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
  onSwitcherMouseEnter,
  onSwitcherMouseLeave,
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
    <SidebarMenuItem
      key={item.id}
      className={cn(
        "w-full min-w-0",
        collapsed ? "justify-center" : undefined,
      )}
    >
      <NavItem
        label={item.label}
        icon={item.icon}
        collapsed={collapsed}
        density={density}
        active={activeId === item.id}
        disabled={isModuleDisabled(item.id, modulesDisabled)}
        className={collapsed ? undefined : "box-border w-full"}
        onClick={() => onNav?.(item.id)}
      />
    </SidebarMenuItem>
  );

  return (
    /* WHAT: Floating tinted glass navigation bar composed from base-nova Sidebar primitives. SCREEN: Rounded 24px glass panel on desktop; slide-over drawer on mobile. EDIT: Width/padding classes below. RISK: Low */
    <SidebarRoot
      variant="floating"
      collapsible={isDrawer ? "none" : "icon"}
      data-slot="gs-sidebar"
      data-variant={variant}
      data-state={collapsed ? "collapsed" : "expanded"}
      className={cn(
        "gap-space-3 text-ui antialiased",
        /* WHAT: Drawer is fluid under --gs-drawer-max; desktop floats as a 24px glass island. RISK: Low */
        isDrawer
          ? "h-full w-full max-w-[min(100%,var(--gs-drawer-max))] items-stretch rounded-none rounded-r-[24px] p-space-4 sm:p-space-6"
          : collapsed
            ? "h-full w-[72px] items-center px-space-2 py-space-3"
            : /* WHAT: Tight even inset so nav rows fill the content column. RISK: Low */
              "h-full w-60 items-stretch p-space-3",
        className,
      )}
      {...props}
    >
      {/* Logo row — mark + dual-color wordmark (collapsed: mark + toggle stacked). */}
      <SidebarHeader
        data-slot="gs-sidebar-logo-row"
        className={cn(
          "relative flex w-full shrink-0 gap-space-2",
          collapsed
            ? "h-auto flex-col items-center justify-center gap-space-2"
            : "min-h-11 flex-row items-center justify-start",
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
            "gs-float-btn gs-sidebar-action border-white/12 bg-white/8 text-sidebar-foreground/90",
            collapsed
              ? "relative"
              : "absolute top-1/2 right-0 -translate-y-1/2",
          )}
          onClick={isDrawer ? onCloseDrawer : onToggleCollapse}
        >
          {variant === "Expanded" ? (
            <PanelLeftClose className="size-6 rtl:rotate-180" aria-hidden />
          ) : variant === "Collapsed" ? (
            <PanelLeftOpen className="size-6 rtl:rotate-180" aria-hidden />
          ) : (
            <X className="size-6" aria-hidden />
          )}
        </Button>
      </SidebarHeader>

      {/* Nav list — Drawer: grouped sections; Expanded/Collapsed: flat list. */}
      <SidebarContent
        data-slot="gs-sidebar-nav"
        className={cn(
          /* WHAT: Stack nav tightly (no justify-between gap); keep divider above Settings. RISK: Low */
          isDrawer ? "gap-0" : "gap-1.5",
          collapsed ? "items-center" : "items-stretch",
        )}
      >
        {isDrawer ? (
          <>
            {/* Unlabeled top: Home + Subject Switcher */}
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu className="gap-0">
                  <SidebarMenuItem>
                    <NavItem
                      label="Home"
                      icon={<LayoutDashboard />}
                      density="drawer"
                      className="w-full"
                      onClick={() => onNav?.("home")}
                    />
                  </SidebarMenuItem>
                </SidebarMenu>
                <SubjectSwitcher
                  code={subjectCode}
                  title={subjectTitle}
                  open={switcherOpen}
                  disabled={!onSwitcherClick && !switcherOpen}
                  className="mt-space-1 w-full"
                  onClick={onSwitcherClick}
                  onMouseEnter={onSwitcherMouseEnter}
                  onMouseLeave={onSwitcherMouseLeave}
                />
              </SidebarGroupContent>
            </SidebarGroup>

            <SidebarGroup>
              <SidebarGroupLabel data-slot="gs-sidebar-section-header">
                Subject
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="gap-0">
                  {SUBJECT_ITEMS.map(renderModuleItem)}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>

            <SidebarGroup>
              <SidebarGroupLabel data-slot="gs-sidebar-section-header">
                Tools
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="gap-0">
                  {TOOLS_ITEMS.map(renderModuleItem)}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>

            <SidebarGroup className="pb-space-2">
              <SidebarGroupLabel data-slot="gs-sidebar-section-header">
                Settings
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="gap-0">
                  {ACCOUNT_ITEMS.map((item) => (
                    <SidebarMenuItem key={item.id}>
                      <NavItem
                        label={item.label}
                        icon={item.icon}
                        density="drawer"
                        active={activeId === item.id}
                        className="w-full"
                        onClick={() => onNav?.(item.id)}
                      />
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </>
        ) : (
          <>
            <SidebarGroup className="min-w-0 w-full">
              <SidebarGroupContent
                className={cn(
                  "w-full min-w-0",
                  collapsed ? "items-center gap-1.5" : "items-stretch gap-1.5",
                )}
              >
                <SidebarMenu
                  className={cn(
                    "w-full min-w-0 gap-1.5",
                    collapsed ? "items-center" : "items-stretch",
                  )}
                >
                  <SidebarMenuItem
                    className={cn(
                      "w-full min-w-0",
                      collapsed ? "justify-center" : undefined,
                    )}
                  >
                    <NavItem
                      label="Home"
                      icon={<LayoutDashboard />}
                      collapsed={collapsed}
                      className={collapsed ? undefined : "box-border w-full"}
                      onClick={() => onNav?.("home")}
                    />
                  </SidebarMenuItem>
                  <SidebarMenuItem
                    className={cn(
                      "w-full min-w-0",
                      collapsed ? "justify-center" : undefined,
                    )}
                  >
                    <SubjectSwitcher
                      code={subjectCode}
                      title={subjectTitle}
                      collapsed={collapsed}
                      open={switcherOpen}
                      /* Parent omits onSwitcherClick when the list must stay closed. */
                      disabled={!onSwitcherClick && !switcherOpen}
                      className={collapsed ? undefined : "box-border w-full"}
                      onClick={onSwitcherClick}
                      onMouseEnter={onSwitcherMouseEnter}
                      onMouseLeave={onSwitcherMouseLeave}
                    />
                  </SidebarMenuItem>
                  {MODULE_ITEMS.map(renderModuleItem)}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>

            <div aria-hidden className="mx-0.5 h-px w-auto shrink-0 bg-sidebar-border" />

            <SidebarFooter
              data-slot="gs-sidebar-bottom"
              className={cn(
                "w-full min-w-0 border-0 p-0 pt-0",
                collapsed ? "items-center" : "items-stretch",
              )}
            >
              <SidebarMenu
                className={cn(
                  "w-full min-w-0 gap-1.5",
                  collapsed ? "items-center" : "items-stretch",
                )}
              >
                {ACCOUNT_ITEMS.map((item) => (
                  <SidebarMenuItem
                    key={item.id}
                    className={cn(
                      "w-full min-w-0",
                      collapsed ? "justify-center" : undefined,
                    )}
                  >
                    <NavItem
                      label={item.label}
                      icon={item.icon}
                      collapsed={collapsed}
                      active={activeId === item.id}
                      className={collapsed ? undefined : "box-border w-full"}
                      onClick={() => onNav?.(item.id)}
                    />
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarFooter>
          </>
        )}
      </SidebarContent>

      {/* WHAT: Edge rail for quick click-to-toggle on desktop without altering any button or icon. RISK: Low. */}
      {!isDrawer ? <SidebarRail onClick={onToggleCollapse} /> : null}
    </SidebarRoot>
  );
}
