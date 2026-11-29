"use client";

// WHAT: Subject popover data + navigation when user picks another subject.
// HOW: useLiveData subjects when signed in with semesters; else goldenSyncSeed list.
// SCREEN: Subject switcher in sidebar / mobile drawer — same module, new subject.
// EDIT: pathForSubjectSwitch rules for which page to open. RISK: Medium — wrong path confuses navigation.

/**
 * Shared subject-switcher list + navigate-on-select for AppShell / MobileDrawer.
 */

import { useRouter } from "next/navigation";
import * as React from "react";

import type { SidebarActiveId } from "@/components/core/sidebar";
import {
  SUBJECT_SWITCHER_EMPTY_LABEL,
  type SubjectSwitcherItem,
} from "@/components/core/subject-switcher-popover";
import { goldenSyncSeed } from "@/data/seed";
import { useLiveData } from "@/hooks/use-live-data";
import { pathForNav } from "@/lib/nav";

export { SUBJECT_SWITCHER_EMPTY_LABEL };

/** Resolve path when picking a subject from the switcher. */
// WHAT: URL to open after switch — keeps user on same module (plan, notes, etc.) when possible.
export function pathForSubjectSwitch(
  activeId: SidebarActiveId,
  subjectId: string,
): string {
  if (
    activeId === "home" ||
    activeId === "account" ||
    activeId === "logout" ||
    activeId === "my-schedule"
  ) {
    // WHAT: Hubs (incl. My Schedule) open Overview so the shell adopts the selected subject.
    return `/subjects/${subjectId}/overview`;
  }
  return pathForNav(activeId, subjectId) ?? `/subjects/${subjectId}/overview`;
}

/** Live or seed items for the subject popover. */
// WHAT: Builds {id, code, title} rows for the popover list.
// HOW: Signed-in → only real subjects (empty until user adds). Demo seed only when signed out.
export function useSubjectSwitcherItems(): {
  items: SubjectSwitcherItem[];
  live: boolean;
} {
  const live = useLiveData();
  const useLiveSubjects = live.signedIn;

  const items = React.useMemo<SubjectSwitcherItem[]>(() => {
    if (useLiveSubjects) {
      return live.subjects.map((s) => ({
        id: s.id,
        code: s.courseCode,
        title: s.title,
      }));
    }
    return goldenSyncSeed.subjects.map((s) => ({
      id: s.id,
      code: s.code,
      title: s.title,
    }));
  }, [useLiveSubjects, live.subjects]);

  return { items, live: useLiveSubjects };
}

/** Open state + select handler that navigates to the same module for the new subject. */
// WHAT: Wires open/close, click handler, and router.push on select. SCREEN: AppShell passes activeId (current sidebar module).
export function useSubjectSwitcherControls(opts: {
  activeId: SidebarActiveId;
  enabled?: boolean;
}) {
  const router = useRouter();
  const { items, live } = useSubjectSwitcherItems();
  const [switcherOpen, setSwitcherOpen] = React.useState(false);
  /* Signed-in empty list stays clickable so users see the empty copy. */
  const enabled = opts.enabled !== false;

  const onSwitcherClick = React.useCallback(() => {
    if (!enabled) return;
    setSwitcherOpen((o) => !o);
  }, [enabled]);

  const onSubjectSelect = React.useCallback(
    (id: string) => {
      setSwitcherOpen(false);
      const path = pathForSubjectSwitch(opts.activeId, String(id));
      router.push(path);
    },
    [opts.activeId, router],
  );

  const closeSwitcher = React.useCallback(() => setSwitcherOpen(false), []);

  return {
    items,
    live,
    empty: live && items.length === 0,
    emptyLabel: SUBJECT_SWITCHER_EMPTY_LABEL,
    switcherOpen: enabled ? switcherOpen : false,
    onSwitcherClick: enabled ? onSwitcherClick : undefined,
    onSubjectSelect,
    closeSwitcher,
    setSwitcherOpen,
  };
}
