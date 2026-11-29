"use client";

// WHAT: Decide if signed-in account can show subject-scoped feature content.
// HOW: useLiveData → loading | no-semester | no-subjects | ready; unsigned → demo.
// SCREEN: Gates Overview/Outcomes/… and hub empties. RISK: Medium.

/**
 * Account content gate — semester/subject readiness for feature empty states.
 */

import { useLiveData } from "@/hooks/use-live-data";

export type AccountContentGate =
  | "loading"
  | "no-semester"
  | "no-subjects"
  | "ready"
  | "demo";

/** Signed-in readiness for subject-scoped UI (not My Schedule). */
export function useAccountContentGate(): {
  gate: AccountContentGate;
  subjectSelected: boolean;
  signedIn: boolean;
} {
  const live = useLiveData();

  if (!live.signedIn) {
    return { gate: "demo", subjectSelected: true, signedIn: false };
  }
  if (!live.ready) {
    return { gate: "loading", subjectSelected: false, signedIn: true };
  }
  if (live.semesters.length === 0) {
    return { gate: "no-semester", subjectSelected: false, signedIn: true };
  }
  if (live.subjects.length === 0) {
    return { gate: "no-subjects", subjectSelected: false, signedIn: true };
  }
  return { gate: "ready", subjectSelected: true, signedIn: true };
}
