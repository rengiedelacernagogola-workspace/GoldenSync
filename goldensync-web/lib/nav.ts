// WHAT: Maps sidebar menu ids to app URLs (dashboard, subject modules, account).
// HOW: pathForNav(id, subjectId) — switch per id; null means parent handles (modal / no route).
// EDIT: Add case when new sidebar link added. KEEP: ids must match SidebarActiveId in components/core. RISK: Medium.

/**
 * Shell navigation helpers — map SidebarActiveId → routes.
 * FLOW: Sidebar / MobileBottomDock onNav. Edit paths here when routes change.
 */

import type { SidebarActiveId } from "@/components/core";

/** Resolve sidebar id to a path for the active subject. */
// WHAT: One-stop route table for sidebar clicks.
// HOW: Missing subjectId → hubs or dashboard (never default to ite-14).
export function pathForNav(
  id: SidebarActiveId,
  subjectId?: string,
): string | null {
  const sid = subjectId?.trim() || null;

  switch (id) {
    case "home":
      return "/dashboard";
    case "overview":
      return sid ? `/subjects/${sid}/overview` : "/dashboard";
    case "outcomes":
      return sid ? `/subjects/${sid}/outcomes` : "/dashboard";
    case "checklist-plan":
    case "plan":
    case "checklist":
      /* plan/checklist ids redirect to merged Checklist Plan. */
      return sid ? `/subjects/${sid}/checklist-plan` : "/dashboard";
    case "notes":
      return sid
        ? `/notes?subject=${encodeURIComponent(sid)}`
        : "/notes";
    case "policies":
      /* Merged into College Faculty (50/50 with Class policies). */
      return sid ? `/subjects/${sid}/faculty` : "/dashboard";
    case "faculty":
      return sid ? `/subjects/${sid}/faculty` : "/dashboard";
    case "grade-calculator":
      return sid
        ? `/calculator?subject=${encodeURIComponent(sid)}`
        : "/calculator";
    case "export":
      return sid ? `/subjects/${sid}/export` : "/dashboard";
    case "attendance":
      return "/attendance";
    case "my-schedule":
      return "/my-schedule";
    case "calculator":
      return sid
        ? `/grading-system?subject=${encodeURIComponent(sid)}`
        : "/grading-system";
    case "account":
      return "/account";
    case "add-subject":
      return null; // parent opens modal
    case "logout":
      return "/sign-in";
    default:
      return null;
  }
}
