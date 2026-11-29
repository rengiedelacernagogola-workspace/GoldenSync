"use client";

// WHAT: Placeholder when a subject module is missing from the syllabus.
// SCREEN: EmptyState without edit CTA (subject edit wizard removed).
// HOW: Used with ?empty=1 query for design QA via Demo Panel.
// EDIT: Figma EmptyModule UI-093 — keep copy aligned with appendix empty module.

/**
 * Empty module panel — Figma EmptyModule (`134:1287`+, UI-093).
 * FLOW: ?empty=1 (Demo Panel) → EmptyState (no edit action).
 */

import { FileText } from "lucide-react";

import { EmptyState } from "@/components/core";

/** Actionless empty module panel for missing syllabus sections. */
export function EmptyModulePanel({ subjectId: _subjectId }: { subjectId: string }) {
  return (
    <EmptyState
      icon={<FileText strokeWidth={1.25} />}
      title="Not in this syllabus."
      body="This section has no content for the subject yet."
      hasAction={false}
      className="min-h-[320px]"
    />
  );
}
