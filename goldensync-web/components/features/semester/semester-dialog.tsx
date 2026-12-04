"use client";

// WHAT: Form to create a semester (label, year level, start/end dates).
// SCREEN: Anchored panel under semester switcher — not a centered modal.
// HOW: Validates dates locally, then POST createSemester when signed in.
// EDIT: FieldHints stay local; Compact+float comes from core FormField/Input.
// KEEP: Date stacking in narrow panel.

/**
 * SemesterCreatePanel — New semester form (anchored under SemesterSwitcher).
 * FLOW: SemesterPicker → New semester… → panel under trigger · conflict check.
 */

import * as React from "react";
import { createPortal } from "react-dom";

import { useAuth } from "@clerk/nextjs";

import { Banner } from "@/components/core/banner";
import { Button } from "@/components/core/button";
import { FormField } from "@/components/core/form-field";
import { Modal } from "@/components/core/modal";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useLiveData } from "@/hooks/use-live-data";
import { ApiClientError } from "@/lib/api/client";
import {
  createSemester,
  type SemesterDto,
} from "@/lib/api/semesters";
import { FIELD_PLACEHOLDERS } from "@/lib/ui/field-placeholders";
import {
  findConflictingSemester,
  isValidSemesterRange,
  parseSemesterDate,
} from "@/lib/domain/semester-dates";
import {
  YEAR_LEVEL_MAX,
  YEAR_LEVEL_MIN,
  yearLevelName,
} from "@/lib/domain/semester-year";
import { cn } from "@/lib/utils";
import { getSequentialLocks } from "@/lib/validation/sequential-form";
import { useProtoActions } from "@/state";

export interface SemesterCreatePanelProps {
  open?: boolean;
  onClose?: () => void;
  onCreated?: (semester: { id?: string; label: string }) => void;
  className?: string;
}

/** WHAT: Compact label for native year-level select. */
const labelClass = "text-ui text-text-secondary";

function defaultStartDate(): string {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

function defaultEndDate(): string {
  const d = new Date();
  d.setMonth(d.getMonth() + 4);
  return d.toISOString().slice(0, 10);
}

/** New semester form panel — no centered modal; parent anchors position. */
export function SemesterCreatePanel({
  open = false,
  onClose,
  onCreated,
  className,
}: SemesterCreatePanelProps) {
  const { isSignedIn } = useAuth();
  const live = useLiveData();
  const { setHasSemester } = useProtoActions();
  const [label, setLabel] = React.useState("1st Semester AY 2026–2027");
  const [yearLevel, setYearLevel] = React.useState(1);
  const [startDate, setStartDate] = React.useState(defaultStartDate);
  const [endDate, setEndDate] = React.useState(defaultEndDate);
  const [fieldError, setFieldError] = React.useState<string | null>(null);
  const [apiError, setApiError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    const handle = window.setTimeout(() => {
      setFieldError(null);
      setApiError(null);
      setYearLevel(1);
      setStartDate(defaultStartDate());
      setEndDate(defaultEndDate());
    }, 0);
    return () => window.clearTimeout(handle);
  }, [open]);

  if (!open) return null;

  // WHAT: Client-side checks before API call (required fields, date order, overlap).
  function validateLocal(): string | null {
    if (!label.trim()) return "Semester label is required.";
    if (label.trim().length > 80) return "Label must be at most 80 characters.";
    if (!startDate || !endDate) return "Start date and end date are required.";
    const start = parseSemesterDate(startDate);
    const end = parseSemesterDate(endDate);
    if (!start || !end) return "Enter valid start and end dates.";
    if (!isValidSemesterRange(start, end)) {
      return "End date must be after start date.";
    }
    if (isSignedIn && live.semesters.length > 0) {
      const conflict = findConflictingSemester(start, end, live.semesters);
      if (conflict) {
        return `Date range overlaps existing semester “${conflict.label}” (${conflict.startDate} → ${conflict.endDate}).`;
      }
    }
    return null;
  }

  async function handleCreate() {
    const localError = validateLocal();
    if (localError) {
      setFieldError(localError);
      setApiError(null);
      return;
    }
    setFieldError(null);
    setApiError(null);

    if (isSignedIn) {
      setSaving(true);
      try {
        const created: SemesterDto = await createSemester({
          label: label.trim(),
          yearLevel,
          startDate,
          endDate,
          skippedWeeks: [],
        });
        setHasSemester(true);
        onCreated?.({ id: created.id, label: created.label });
        onClose?.();
      } catch (err) {
        setApiError(
          err instanceof ApiClientError
            ? err.message
            : "Could not create semester.",
        );
      } finally {
        setSaving(false);
      }
      return;
    }

    // WHAT: Unsigned / demo path — no API; only proto flag hasSemester.
    setHasSemester(true);
    onCreated?.({ label: label.trim() });
    onClose?.();
  }

  if (typeof document === "undefined") return null;

  const semLocks = getSequentialLocks([
    { key: "label", label: "Semester label", valid: label.trim().length > 0 },
    {
      key: "yearLevel",
      label: "Year level",
      valid: yearLevel >= YEAR_LEVEL_MIN && yearLevel <= YEAR_LEVEL_MAX,
    },
    {
      key: "startDate",
      label: "Start date",
      valid: Boolean(parseSemesterDate(startDate)),
    },
    {
      key: "endDate",
      label: "End date",
      valid: Boolean(parseSemesterDate(endDate)),
    },
  ] as const);

  return createPortal(
    <div
      data-slot="gs-semester-create-panel"
      className="gs-overlay-backdrop fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto p-3 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose?.();
      }}
    >
      <Modal
        title="New semester"
        description="Set your semester label, year level, and dates."
        onClose={() => {
          if (!saving) onClose?.();
        }}
        className={cn("max-w-md", className)}
        footer={
          <>
            <Button
              variant="Secondary"
              size="md"
              disabled={saving}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              variant="Primary"
              size="md"
              onClick={() => void handleCreate()}
              disabled={saving}
            >
              {saving ? "Creating…" : "Create semester"}
            </Button>
          </>
        }
      >
        <div className="flex w-full flex-col gap-3.5">
          {fieldError ? (
            <Banner
              variant="Error"
              message={fieldError}
              hasAction={false}
              className="w-full"
            />
          ) : null}
          {apiError ? (
            <Banner
              variant="Error"
              message={apiError}
              hasAction={false}
              className="w-full"
            />
          ) : null}
          <FormField
            label="Semester label"
            required
            hasHelper={false}
            inputProps={{
              value: label,
              maxLength: 80,
              placeholder: FIELD_PLACEHOLDERS.semesterLabel,
              onChange: (e) => setLabel(e.target.value),
            }}
          />
          <div className="flex w-full min-w-0 flex-col items-start gap-1.5">
            <div className={cn("flex w-full items-start gap-1", labelClass)}>
              <label htmlFor="gs-semester-year-level">Year level</label>
              <span className="text-[#f87171]" aria-hidden>
                *
              </span>
            </div>
            <Select
              value={String(yearLevel)}
              disabled={semLocks.disabled.yearLevel}
              onValueChange={(v) => {
                if (v != null) setYearLevel(Number(v));
              }}
            >
              <SelectTrigger
                id="gs-semester-year-level"
                title={semLocks.reason.yearLevel}
                className="gs-float-btn h-9 min-h-9 w-full rounded-[12px] bg-white/[0.06] px-3 text-ui font-medium text-text-primary focus-visible:border-brand-gold/55 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <SelectValue>{yearLevelName(yearLevel)}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {Array.from(
                  { length: YEAR_LEVEL_MAX - YEAR_LEVEL_MIN + 1 },
                  (_, i) => YEAR_LEVEL_MIN + i,
                ).map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {yearLevelName(n)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField
              label="Start date"
              required
              hasHelper={false}
              className="[&_[data-slot=gs-input]]:min-w-0 [&_[data-slot=gs-input]]:pr-1"
              inputProps={{
                type: "date",
                disabled: semLocks.disabled.startDate,
                tooltip: semLocks.reason.startDate,
                value: startDate,
                onChange: (e) => setStartDate(e.target.value),
              }}
            />
            <FormField
              label="End date"
              required
              hasHelper={false}
              className="[&_[data-slot=gs-input]]:min-w-0 [&_[data-slot=gs-input]]:pr-1"
              inputProps={{
                type: "date",
                disabled: semLocks.disabled.endDate,
                tooltip: semLocks.reason.endDate,
                value: endDate,
                onChange: (e) => setEndDate(e.target.value),
              }}
            />
          </div>
        </div>
      </Modal>
    </div>,
    document.body,
  );
}

/** @deprecated Use SemesterCreatePanel — kept name for older imports. */
export const SemesterDialog = SemesterCreatePanel;
