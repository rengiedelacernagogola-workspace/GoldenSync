"use client";

// WHAT: Popover panel listing subjects to switch active course context.
// SCREEN: Opens from SubjectSwitcher in sidebar/drawer — green check on active.
// HOW: subjects[] + activeId + onSelect; shared choice-wheel chrome (phone + desktop).
// KEEP: Empty hint only appears here after click — not on the trigger button.
// EDIT: Wheel / choice styles via Menu + globals .gs-choice-*.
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
 * Same rolling choice design as Select / Menu (desktop + phone).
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
      className={cn("w-48", className)}
      {...props}
    >
      {isEmpty ? (
        <p
          role="alert"
          className="px-space-2 py-space-1.5 text-center text-ui font-medium text-status-error"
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
              aria-selected={selected}
              onClick={() => onSubjectSelect?.(item.id)}
              className={cn(
                "gs-choice-row relative flex w-full min-h-9 items-center justify-center rounded-[12px] px-8 py-2",
                "text-center text-text-secondary/85 outline-none",
                selected && "text-text-primary",
              )}
            >
              <span className="min-w-0 flex-1 truncate text-center font-mono text-ui font-semibold antialiased">
                {item.code}
              </span>
              {selected ? (
                <Check
                  aria-hidden
                  className="pointer-events-none absolute right-2 size-4 text-status-success"
                  strokeWidth={3}
                />
              ) : null}
            </button>
          );
        })
      )}
    </Popover>
  );
}
