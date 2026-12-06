// WHAT: Central TanStack Query key factory for live account / subject data.
// HOW: Keep keys stable so invalidateQueries hits the right caches.
// SCREEN: Invisible — used by hooks under LiveDataProvider / subject pages.
// KEEP: Prefix `gs` so we never collide with third-party query keys.
// RISK: Medium — wrong keys cause stale UI or missed invalidation.

/**
 * Query keys for GoldenSync server-backed data.
 */

export const queryKeys = {
  root: ["gs"] as const,
  account: ["gs", "account"] as const,
  me: ["gs", "me"] as const,
  semesters: ["gs", "semesters"] as const,
  subjects: (semesterId: string) =>
    ["gs", "subjects", semesterId] as const,
  subjectDetail: (subjectId: string) =>
    ["gs", "subject", subjectId] as const,
  manualChecklist: (subjectId: string) =>
    ["gs", "manual-checklist", subjectId] as const,
};
