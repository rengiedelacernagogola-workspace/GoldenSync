"use client";

/**
 * WHAT: Composable, RTL-ready base-nova Sidebar primitives adapted to GoldenSync's floating glass theme.
 * HOW: Provides SidebarProvider + useSidebar context (controlled or uncontrolled, Ctrl/Cmd+B shortcut) and structural subcomponents (SidebarHeader, SidebarContent, SidebarFooter, SidebarGroup, SidebarMenu, SidebarRail, SidebarTrigger, SidebarInset).
 * SCREEN: Powers the floating emerald-glass desktop sidebar (240px expanded / 72px icon-only) and mobile drawer without changing icons or navigation logic.
 * EDIT: Adjust SIDEBAR_WIDTH, SIDEBAR_WIDTH_ICON, or SIDEBAR_KEYBOARD_SHORTCUT below.
 * KEEP: data-side, data-state, data-collapsible, and physical RTL positioning classes so LTR and RTL layouts stay aligned.
 * RISK: Low — layout and composition primitives only.
 */

import { PanelLeftIcon } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/utils";

const SIDEBAR_WIDTH = "15rem";
const SIDEBAR_WIDTH_ICON = "4.5rem";
const SIDEBAR_WIDTH_MOBILE = "18rem";
const SIDEBAR_KEYBOARD_SHORTCUT = "b";

type SidebarContextProps = {
  state: "expanded" | "collapsed";
  open: boolean;
  setOpen: (open: boolean | ((value: boolean) => boolean)) => void;
  openMobile: boolean;
  setOpenMobile: React.Dispatch<React.SetStateAction<boolean>>;
  isMobile: boolean;
  toggleSidebar: () => void;
};

const SidebarContext = React.createContext<SidebarContextProps | null>(null);

function useSidebar() {
  const context = React.useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider.");
  }
  return context;
}

function useOptionalSidebar() {
  return React.useContext(SidebarContext);
}

function useIsMobile(breakpoint = 768) {
  const [isMobile, setIsMobile] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
    const onChange = () => setIsMobile(mql.matches);
    onChange();
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [breakpoint]);

  return isMobile;
}

function SidebarProvider({
  defaultOpen = true,
  open: openProp,
  onOpenChange: setOpenProp,
  className,
  style,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const isMobile = useIsMobile();
  const [openMobile, setOpenMobile] = React.useState(false);
  const [_open, _setOpen] = React.useState(defaultOpen);
  const open = openProp ?? _open;

  const setOpen = React.useCallback(
    (value: boolean | ((value: boolean) => boolean)) => {
      const next = typeof value === "function" ? value(open) : value;
      if (setOpenProp) {
        setOpenProp(next);
      } else {
        _setOpen(next);
      }
    },
    [setOpenProp, open],
  );

  const toggleSidebar = React.useCallback(() => {
    if (isMobile) {
      setOpenMobile((prev) => !prev);
    } else {
      setOpen((prev) => !prev);
    }
  }, [isMobile, setOpen]);

  // WHAT: Global Ctrl+B (Windows/Linux) or Cmd+B (macOS) shortcut to toggle sidebar collapse. RISK: Low.
  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key.toLowerCase() === SIDEBAR_KEYBOARD_SHORTCUT &&
        (event.metaKey || event.ctrlKey)
      ) {
        event.preventDefault();
        toggleSidebar();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleSidebar]);

  const state = open ? "expanded" : "collapsed";

  const contextValue = React.useMemo<SidebarContextProps>(
    () => ({
      state,
      open,
      setOpen,
      isMobile,
      openMobile,
      setOpenMobile,
      toggleSidebar,
    }),
    [state, open, setOpen, isMobile, openMobile, setOpenMobile, toggleSidebar],
  );

  return (
    <SidebarContext.Provider value={contextValue}>
      <div
        data-slot="sidebar-wrapper"
        data-state={state}
        style={
          {
            "--sidebar-width": SIDEBAR_WIDTH,
            "--sidebar-width-icon": SIDEBAR_WIDTH_ICON,
            "--sidebar-width-mobile": SIDEBAR_WIDTH_MOBILE,
            ...style,
          } as React.CSSProperties
        }
        className={cn(
          "group/sidebar-wrapper flex min-h-0 w-full min-w-0",
          className,
        )}
        {...props}
      >
        {children}
      </div>
    </SidebarContext.Provider>
  );
}

function Sidebar({
  side = "left",
  variant = "floating",
  collapsible = "icon",
  dir,
  className,
  children,
  ...props
}: React.ComponentProps<"aside"> & {
  side?: "left" | "right";
  variant?: "sidebar" | "floating" | "inset";
  collapsible?: "offcanvas" | "icon" | "none";
}) {
  const ctx = useOptionalSidebar();
  const state = ctx?.state ?? "expanded";

  return (
    <aside
      dir={dir}
      data-slot="sidebar"
      data-sidebar="sidebar"
      data-state={state}
      data-collapsible={state === "collapsed" ? collapsible : ""}
      data-variant={variant}
      data-side={side}
      className={cn(
        "group peer gs-glass-chrome relative flex h-full shrink-0 flex-col overflow-hidden text-sidebar-foreground transition-[width] duration-200 ease-linear",
        "data-[side=left]:left-0 data-[side=right]:right-0",
        variant === "floating" && "rounded-[24px]",
        collapsible === "icon" &&
          "w-(--sidebar-width,15rem) data-[state=collapsed]:w-(--sidebar-width-icon,4.5rem)",
        collapsible === "offcanvas" &&
          "w-(--sidebar-width,15rem) data-[state=collapsed]:w-0 data-[state=collapsed]:border-0 data-[state=collapsed]:p-0",
        collapsible === "none" && "w-(--sidebar-width,15rem)",
        className,
      )}
      {...props}
    >
      {children}
    </aside>
  );
}

function SidebarTrigger({
  className,
  onClick,
  ...props
}: React.ComponentProps<"button">) {
  const { toggleSidebar } = useSidebar();

  return (
    <button
      type="button"
      data-sidebar="trigger"
      data-slot="sidebar-trigger"
      className={cn(
        "gs-float-btn inline-flex size-11 shrink-0 items-center justify-center rounded-[14px] border border-sidebar-border bg-sidebar-accent text-sidebar-foreground transition-colors hover:border-sidebar-ring",
        className,
      )}
      onClick={(event) => {
        onClick?.(event);
        toggleSidebar();
      }}
      {...props}
    >
      <PanelLeftIcon className="size-5 rtl:rotate-180" aria-hidden />
      <span className="sr-only">Toggle Sidebar</span>
    </button>
  );
}

function SidebarRail({
  className,
  onClick,
  ...props
}: React.ComponentProps<"button">) {
  const ctx = useOptionalSidebar();

  return (
    <button
      type="button"
      data-sidebar="rail"
      data-slot="sidebar-rail"
      aria-label="Toggle Sidebar"
      tabIndex={-1}
      title="Toggle Sidebar (Ctrl+B)"
      onClick={(event) => {
        if (onClick) {
          onClick(event);
          return;
        }
        ctx?.toggleSidebar();
      }}
      className={cn(
        "hover:after:bg-sidebar-ring/60 absolute inset-y-4 z-20 hidden w-3 cursor-ew-resize transition-all ease-linear group-data-[side=left]:right-0 group-data-[side=right]:left-0 after:absolute after:inset-y-0 after:start-1/2 after:w-[2px] after:rounded-full after:transition-colors md:flex",
        className,
      )}
      {...props}
    />
  );
}

function SidebarInset({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-inset"
      className={cn(
        "relative flex min-h-0 min-w-0 flex-1 flex-col",
        className,
      )}
      {...props}
    />
  );
}

function SidebarHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-header"
      data-sidebar="header"
      className={cn("flex w-full shrink-0 flex-col gap-space-2", className)}
      {...props}
    />
  );
}

function SidebarFooter({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-footer"
      data-sidebar="footer"
      className={cn("flex w-full shrink-0 flex-col gap-space-1", className)}
      {...props}
    />
  );
}

function SidebarSeparator({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      role="separator"
      data-slot="sidebar-separator"
      data-sidebar="separator"
      className={cn("h-px w-full shrink-0 bg-sidebar-border", className)}
      {...props}
    />
  );
}

function SidebarContent({
  className,
  ...props
}: React.ComponentProps<"nav">) {
  return (
    <nav
      data-slot="sidebar-content"
      data-sidebar="content"
      className={cn(
        "flex min-h-0 w-full flex-1 flex-col overflow-x-clip overflow-y-auto",
        className,
      )}
      {...props}
    />
  );
}

function SidebarGroup({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-group"
      data-sidebar="group"
      className={cn("relative flex w-full min-w-0 flex-col", className)}
      {...props}
    />
  );
}

function SidebarGroupLabel({
  className,
  ...props
}: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="sidebar-group-label"
      data-sidebar="group-label"
      className={cn(
        "mt-space-3 mb-space-1 px-space-2 text-ui-sm font-medium text-sidebar-foreground/70",
        className,
      )}
      {...props}
    />
  );
}

function SidebarGroupAction({
  className,
  ...props
}: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      data-slot="sidebar-group-action"
      data-sidebar="group-action"
      className={cn(
        "absolute top-2.5 right-2 flex size-6 items-center justify-center rounded-md text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground",
        className,
      )}
      {...props}
    />
  );
}

function SidebarGroupContent({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-group-content"
      data-sidebar="group-content"
      className={cn("flex w-full flex-col", className)}
      {...props}
    />
  );
}

function SidebarMenu({
  className,
  ...props
}: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="sidebar-menu"
      data-sidebar="menu"
      className={cn("flex w-full min-w-0 list-none flex-col gap-space-1", className)}
      {...props}
    />
  );
}

function SidebarMenuItem({
  className,
  ...props
}: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="sidebar-menu-item"
      data-sidebar="menu-item"
      className={cn("group/menu-item relative flex w-full", className)}
      {...props}
    />
  );
}

function SidebarMenuButton({
  isActive = false,
  className,
  render,
  children,
  ...props
}: React.ComponentProps<"button"> & {
  isActive?: boolean;
  render?: React.ReactElement<Record<string, unknown>>;
}) {
  const classes = cn(
    "peer/menu-button flex w-full items-center gap-space-2 overflow-hidden rounded-[14px] p-space-2 text-left text-ui outline-none transition-colors",
    "hover:bg-white/16 hover:text-sidebar-foreground",
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-ring",
    "data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground",
    className,
  );

  if (render && React.isValidElement(render)) {
    return React.cloneElement(render, {
      "data-slot": "sidebar-menu-button",
      "data-sidebar": "menu-button",
      "data-active": isActive ? "true" : undefined,
      className: cn(classes, render.props.className as string | undefined),
      children: children ?? (render.props.children as React.ReactNode),
    });
  }

  return (
    <button
      type="button"
      data-slot="sidebar-menu-button"
      data-sidebar="menu-button"
      data-active={isActive ? "true" : undefined}
      className={classes}
      {...props}
    >
      {children}
    </button>
  );
}

function SidebarMenuAction({
  className,
  ...props
}: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      data-slot="sidebar-menu-action"
      data-sidebar="menu-action"
      className={cn(
        "absolute top-1/2 right-2 flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-sidebar-foreground/70 transition-opacity hover:bg-sidebar-accent hover:text-sidebar-foreground",
        className,
      )}
      {...props}
    />
  );
}

function SidebarMenuBadge({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="sidebar-menu-badge"
      data-sidebar="menu-badge"
      className={cn(
        "pointer-events-none ml-auto flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-medium tabular-nums text-sidebar-foreground/80",
        className,
      )}
      {...props}
    />
  );
}

function SidebarMenuSkeleton({
  className,
  showIcon = false,
  ...props
}: React.ComponentProps<"div"> & {
  showIcon?: boolean;
}) {
  return (
    <div
      data-slot="sidebar-menu-skeleton"
      data-sidebar="menu-skeleton"
      className={cn("flex h-11 items-center gap-space-2 rounded-[14px] px-space-2", className)}
      {...props}
    >
      {showIcon ? (
        <div className="size-9 shrink-0 animate-pulse rounded-[10px] bg-white/10" />
      ) : null}
      <div className="h-4 flex-1 animate-pulse rounded-md bg-white/10" />
    </div>
  );
}

function SidebarMenuSub({
  className,
  ...props
}: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="sidebar-menu-sub"
      data-sidebar="menu-sub"
      className={cn(
        "mx-3.5 flex min-w-0 list-none flex-col gap-1 border-l border-sidebar-border px-2.5 py-0.5",
        className,
      )}
      {...props}
    />
  );
}

function SidebarMenuSubItem({
  className,
  ...props
}: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="sidebar-menu-sub-item"
      data-sidebar="menu-sub-item"
      className={cn("group/menu-sub-item relative", className)}
      {...props}
    />
  );
}

function SidebarMenuSubButton({
  isActive = false,
  className,
  ...props
}: React.ComponentProps<"a"> & {
  isActive?: boolean;
}) {
  return (
    <a
      data-slot="sidebar-menu-sub-button"
      data-sidebar="menu-sub-button"
      data-active={isActive ? "true" : undefined}
      className={cn(
        "flex h-8 min-w-0 items-center gap-2 overflow-hidden rounded-lg px-2 text-ui-sm text-sidebar-foreground/85 outline-none transition-colors hover:bg-white/12 hover:text-sidebar-foreground data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-foreground",
        className,
      )}
      {...props}
    />
  );
}

export {
  SIDEBAR_KEYBOARD_SHORTCUT,
  SIDEBAR_WIDTH,
  SIDEBAR_WIDTH_ICON,
  SIDEBAR_WIDTH_MOBILE,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
};
