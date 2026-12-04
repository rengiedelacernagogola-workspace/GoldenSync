"use client";

// WHAT: Popover panel listing subjects to switch active course context.
// SCREEN: Opens from SubjectSwitcher in sidebar/drawer — checkmark on active.
// HOW: subjects[] + activeId + onSelect from useSubjectSwitcherControls hook.
// KEEP: Empty hint only appears here after click — not on the trigger button.
// EDIT: Compact 11px rows + light float shell (this popover only).
// RISK: Low

/**
 * SubjectSwitcherPopover — subject list panel (Figma `97:9811` / Empty `97:9945`, UI-053).
 * FLOW: SubjectSwitcher Active → Popover SubjectList (check on active) or Empty error copy.
 * RULE: max 20 subjects; empty click shows error “Add Subjects First to view features”.
 */

import { Check } from "lucide-react";
import * as React from "react";

import { Popover } from "@/components/core/menu";
import { cn } from "@/lib/utils";
import type { SubjectId } from "@/domain/types";

/** Shown as an error in the popover when the user opens the switcher with no subjects. */
export const SUBJECT_SWITCHER_EMPTY_LABEL =
  "Add Subjects First to view features";

export interface SubjectSwitcherItem {
  id: SubjectId | string;
  code: string;
  title: string;
}

export interface SubjectSwitcherPopoverProps
  extends React.HTMLAttributes<HTMLDivElement> {
  items?: readonly SubjectSwitcherItem[];
  activeId?: SubjectId | string | null;
  empty?: boolean;
  emptyLabel?: string;
  /** Pick a subject — closes list in parent. */
  onSubjectSelect?: (id: SubjectId | string) => void;
}

/**
 * Floating subject list — parent positions under SubjectSwitcher (8 px gap).
 * Compact 11px density + light float shell (scoped to this popover only).
 */
export function SubjectSwitcherPopover({
  className,
  items = [],
  activeId = null,
  empty = false,
  emptyLabel = SUBJECT_SWITCHER_EMPTY_LABEL,
  onSubjectSelect,
  ...props
}: SubjectSwitcherPopoverProps) {
  const isEmpty = empty || items.length === 0;

  return (
    <Popover
      aria-label="Subjects"
      data-slot="gs-subject-switcher-popover"
      className={cn(
        "gs-glass-overlay max-h-[7.25rem] w-48 gap-1.5 overflow-y-auto overscroll-contain rounded-[20px] p-space-2 shadow-[0_18px_48px_rgba(0,0,0,0.55)] ring-1 ring-white/15",
        className,
      )}
      {...props}
    >
      {isEmpty ? (
        <p
          role="alert"
          className="px-space-2 py-space-1.5 text-ui font-medium text-status-error"
        >
          {emptyLabel}
        </p>
      ) : (
        items.map((item) => {
          const selected = item.id === activeId;
          return (
            <button
              key={String(item.id)}
              type="button"
              role="menuitem"
              title={item.title}
              data-slot="gs-subject-switcher-item"
              data-selected={selected ? "true" : undefined}
              onClick={() => onSubjectSelect?.(item.id)}
              className={cn(
                "gs-float-btn relative flex w-full items-center justify-between gap-space-2 rounded-[12px] bg-white/[0.06] px-space-3 py-2",
                "min-h-9 text-left outline-none",
                "hover:bg-surface-glass focus-visible:border-2 focus-visible:border-border-focus",
                selected && "!border-brand-gold/55 bg-accent-glass-bg",
              )}
            >
              <span className="min-w-0 flex-1 truncate font-mono text-ui font-semibold antialiased text-text-primary">
                {item.code}
              </span>
              {selected ? (
                <Check
                  aria-hidden
                  className="size-4 shrink-0 text-status-success"
                  strokeWidth={3}
                />
              ) : (
                <span className="size-4 shrink-0" aria-hidden />
              )}
            </button>
          );
        })
      )}
    </Popover>
  );
}
