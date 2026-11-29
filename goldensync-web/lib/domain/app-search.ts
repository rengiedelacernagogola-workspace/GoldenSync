// WHAT: Pure client search index matching for command palette.
// HOW: Lowercase includes on label/haystack; no server.
// SCREEN: Ctrl/Cmd+K search.
// RISK: Low.

/**
 * In-app search ranking helpers (client-side).
 */

export type SearchHitKind = "subject" | "plan" | "note" | "nav";

export type SearchHit = {
  id: string;
  kind: SearchHitKind;
  label: string;
  detail: string;
  href: string;
  /** Concatenated text used for filtering. */
  haystack: string;
};

export function normalizeQuery(q: string): string {
  return q.trim().toLowerCase().replace(/\s+/g, " ");
}

/** True when every query token appears somewhere in haystack. */
export function matchesQuery(haystack: string, query: string): boolean {
  const q = normalizeQuery(query);
  if (!q) return true;
  const hay = haystack.toLowerCase();
  return q.split(" ").every((token) => token && hay.includes(token));
}

export function filterSearchHits(
  hits: SearchHit[],
  query: string,
  limit = 40,
): SearchHit[] {
  const q = normalizeQuery(query);
  if (!q) {
    return hits.filter((h) => h.kind === "nav" || h.kind === "subject").slice(0, limit);
  }
  return hits.filter((h) => matchesQuery(h.haystack, q)).slice(0, limit);
}

export function buildNavHits(subjectId?: string | null): SearchHit[] {
  const sid = subjectId?.trim() || null;
  const rows: Array<{ id: string; label: string; href: string; detail: string }> = [
    { id: "nav-home", label: "Dashboard", href: "/dashboard", detail: "Home" },
    { id: "nav-schedule", label: "My Schedule", href: "/my-schedule", detail: "Timetable" },
    { id: "nav-notes", label: "Notes", href: "/notes", detail: "All notes" },
    {
      id: "nav-calculator",
      label: "Grade Calculator",
      href: sid ? `/calculator?subject=${encodeURIComponent(sid)}` : "/calculator",
      detail: "Scores",
    },
    {
      id: "nav-grading",
      label: "Grading System",
      href: sid
        ? `/grading-system?subject=${encodeURIComponent(sid)}`
        : "/grading-system",
      detail: "Template",
    },
    { id: "nav-account", label: "Account", href: "/account", detail: "Settings" },
  ];
  if (sid) {
    rows.push(
      {
        id: "nav-overview",
        label: "Overview",
        href: `/subjects/${sid}/overview`,
        detail: "Subject home",
      },
      {
        id: "nav-plan",
        label: "Checklist Plan",
        href: `/subjects/${sid}/checklist-plan`,
        detail: "Study weeks",
      },
    );
  }
  return rows.map((r) => ({
    id: r.id,
    kind: "nav" as const,
    label: r.label,
    detail: r.detail,
    href: r.href,
    haystack: `${r.label} ${r.detail}`,
  }));
}
