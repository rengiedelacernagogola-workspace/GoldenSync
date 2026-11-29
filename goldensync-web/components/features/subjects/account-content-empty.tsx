"use client";

// WHAT: Shared empty panels when account has no semester or no subjects.
// SCREEN: Subject modules + Notes / Calculator / Grading hubs.
// HOW: Chained wizard CTAs — semester → add subject (global modal).
// RISK: Low

/**
 * Account content empty — create semester or add subject guidance.
 */

import * as React from "react";

import { SetupEmptyWizard } from "@/components/features/onboarding/setup-empty-wizard";
import type { AccountContentGate } from "@/hooks/use-account-content-gate";

export type AccountContentEmptyProps = {
  /** Which empty branch to show. */
  kind: Extract<AccountContentGate, "no-semester" | "no-subjects">;
  className?: string;
};

/** Centered empty for missing semester or subjects. */
export function AccountContentEmpty({
  kind,
  className,
}: AccountContentEmptyProps) {
  return (
    <SetupEmptyWizard
      className={className}
      step={kind === "no-semester" ? "semester" : "subject"}
    />
  );
}

/** True when the gate should replace feature content with an empty panel. */
export function isAccountContentBlocked(
  gate: AccountContentGate,
): gate is "no-semester" | "no-subjects" {
  return gate === "no-semester" || gate === "no-subjects";
}
