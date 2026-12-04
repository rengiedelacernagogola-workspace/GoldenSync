"use client";

/**
 * WHAT: Add / Edit Class form for My Schedule.
 * HOW: Subject dropdown suggests code/title; Custom for free type; header Cancel+Save.
 * SCREEN: Form inherits Compact+float from core; right-side FieldHints stay local.
 * EDIT: Hint strings below. KEEP: validation + overlap rules.
 * RISK: Medium — form UX only; server remains source of truth for overlaps.
 */

import { Check } from "lucide-react";
import * as React from "react";

import { Backdrop } from "@/components/core/backdrop";
import { Button } from "@/components/core/button";
import { FormField } from "@/components/core/form-field";
import { Modal } from "@/components/core/modal";
import { DeleteConfirmDialog } from "@/components/ui/alert-dialog";
import { normalizeCourseCode } from "@/lib/domain/course-code";
import { zodFieldErrors } from "@/lib/validation/form-errors";
import { createScheduleClassSchema } from "@/lib/validation/schedule";
import {
  SCHEDULE_DAY_FULL,
  findOverlapConflict,
  isEndAfterStart,
  type ScheduleDayOfWeek,
  type ScheduleModeValue,
} from "@/lib/domain/schedule";
import {
  SCHEDULE_COLOR_PALETTE,
  isScheduleColorKey,
  suggestUniqueColorKey,
  type ScheduleColorKey,
} from "@/lib/domain/schedule-subject-color";
import type { ScheduleClassDto } from "@/lib/api/schedule";
import { compactSelectClass } from "@/lib/ui/compact-field";
import { FIELD_PLACEHOLDERS } from "@/lib/ui/field-placeholders";
import { cn } from "@/lib/utils";
import { getSequentialLocks } from "@/lib/validation/sequential-form";

export type ScheduleClassType = "LABORATORY" | "LECTURE";

export type ScheduleFormValues = {
  courseCode: string;
  courseTitle: string;
  dayOfWeek: ScheduleDayOfWeek;
  startTime: string;
  endTime: string;
  location: string;
  classType: ScheduleClassType;
  mode: ScheduleModeValue;
  colorKey: ScheduleColorKey;
};

/** WHAT: One existing subject offered in the suggest dropdown. */
export type ScheduleSubjectOption = {
  id: string;
  courseCode: string;
  title: string;
};

export interface ScheduleClassFormModalProps {
  open: boolean;
  mode: "add" | "edit";
  initial?: ScheduleClassDto | null;
  /** Live subjects — used to suggest course code / title. */
  subjects?: ScheduleSubjectOption[];
  /** All classes for overlap preview (exclude current when editing). */
  existing: ScheduleClassDto[];
  saving?: boolean;
  error?: string | null;
  onClose: () => void;
  onSave: (values: ScheduleFormValues) => void | Promise<void>;
}

const CUSTOM_VALUE = "__custom__";

/** Stable empty list — avoids effect thrash when callers omit `subjects`. */
const EMPTY_SUBJECTS: ScheduleSubjectOption[] = [];

/** WHAT: Compact label for native selects / radios (FormField labels come from core). */
const labelClass = "text-ui text-text-secondary";

/** Colors already used by other course codes (not this one). */
function usedColorKeysForOthers(
  existing: ScheduleClassDto[],
  courseCode: string,
  excludeId?: string,
): ScheduleColorKey[] {
  const norm = normalizeCourseCode(courseCode);
  const keys: ScheduleColorKey[] = [];
  const seen = new Set<string>();
  for (const row of existing) {
    if (excludeId && row.id === excludeId) continue;
    if (normalizeCourseCode(row.courseCode) === norm) continue;
    const key = isScheduleColorKey(row.colorKey) ? row.colorKey : null;
    if (!key || seen.has(key)) continue;
    seen.add(key);
    keys.push(key);
  }
  return keys;
}

/** Existing color for this course code, if any. */
function colorKeyForCourse(
  existing: ScheduleClassDto[],
  courseCode: string,
): ScheduleColorKey | null {
  const norm = normalizeCourseCode(courseCode);
  if (!norm) return null;
  for (const row of existing) {
    if (normalizeCourseCode(row.courseCode) !== norm) continue;
    if (isScheduleColorKey(row.colorKey)) return row.colorKey;
  }
  return null;
}

const emptyValues = (
  day: ScheduleDayOfWeek = 1,
  colorKey: ScheduleColorKey = "blue",
): ScheduleFormValues => ({
  courseCode: "",
  courseTitle: "",
  dayOfWeek: day,
  startTime: "",
  endTime: "",
  location: "",
  classType: "LECTURE",
  mode: "FACE_TO_FACE",
  colorKey,
});

function fromDto(row: ScheduleClassDto): ScheduleFormValues {
  return {
    courseCode: row.courseCode,
    courseTitle: row.courseTitle,
    dayOfWeek: row.dayOfWeek as ScheduleDayOfWeek,
    startTime: row.startTime,
    endTime: row.endTime,
    location: row.location,
    classType:
      (row as ScheduleClassDto & { classType?: ScheduleClassType }).classType ??
      "LECTURE",
    mode: row.mode,
    colorKey: isScheduleColorKey(row.colorKey) ? row.colorKey : "blue",
  };
}

function matchSubjectId(
  subjects: ScheduleSubjectOption[],
  code: string,
  title: string,
): string {
  const c = code.trim().toLowerCase();
  const t = title.trim().toLowerCase();
  const hit = subjects.find(
    (s) =>
      s.courseCode.trim().toLowerCase() === c &&
      s.title.trim().toLowerCase() === t,
  );
  return hit?.id ?? CUSTOM_VALUE;
}

export function ScheduleClassFormModal({
  open,
  mode,
  initial = null,
  subjects: subjectsProp,
  existing,
  saving = false,
  error = null,
  onClose,
  onSave,
}: ScheduleClassFormModalProps) {
  const subjects = subjectsProp ?? EMPTY_SUBJECTS;
  const [values, setValues] = React.useState<ScheduleFormValues>(emptyValues());
  const [baseline, setBaseline] = React.useState<ScheduleFormValues>(emptyValues());
  const [subjectPick, setSubjectPick] = React.useState<string>(CUSTOM_VALUE);
  /** Last auto-filled pair — used to clear only when still matching suggestion. */
  const [suggested, setSuggested] = React.useState<{
    code: string;
    title: string;
  } | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<
    Partial<Record<keyof ScheduleFormValues, string>>
  >({});
  const [submitted, setSubmitted] = React.useState(false);

  // WHAT: Reset editable values only when the dialog opens or the edited row changes.
  React.useEffect(() => {
    if (!open) return;
    let next: ScheduleFormValues;
    if (initial) {
      next = fromDto(initial);
    } else {
      const suggestedKey = suggestUniqueColorKey(
        usedColorKeysForOthers(existing, ""),
      );
      next = emptyValues(1, suggestedKey);
    }
    setValues(next);
    setBaseline(next);
    setFieldErrors({});
    setSubmitted(false);
    const pick = matchSubjectId(subjects, next.courseCode, next.courseTitle);
    setSubjectPick(pick);
    if (pick !== CUSTOM_VALUE) {
      const s = subjects.find((x) => x.id === pick);
      setSuggested(
        s
          ? { code: s.courseCode, title: s.title }
          : { code: next.courseCode, title: next.courseTitle },
      );
    } else {
      setSuggested(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- subjects synced separately
  }, [open, initial]);

  // WHAT: Keep subject pick in sync when suggestions load without wiping typed fields.
  React.useEffect(() => {
    if (!open) return;
    setSubjectPick((prev) => {
      if (prev !== CUSTOM_VALUE && subjects.some((s) => s.id === prev)) {
        return prev;
      }
      return matchSubjectId(subjects, values.courseCode, values.courseTitle);
    });
  }, [open, subjects, values.courseCode, values.courseTitle]);

  const dirty = React.useMemo(
    () => JSON.stringify(values) !== JSON.stringify(baseline),
    [values, baseline],
  );

  function setField<K extends keyof ScheduleFormValues>(
    key: K,
    value: ScheduleFormValues[K],
  ) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  /**
   * WHAT: User picked a subject or Custom from the suggest dropdown.
   * HOW: Subject → fill code/title; Custom → clear only if fields still match last suggestion.
   */
  function handleSubjectPick(nextId: string) {
    setSubjectPick(nextId);
    if (nextId === CUSTOM_VALUE) {
      setValues((prev) => {
        if (
          suggested &&
          prev.courseCode === suggested.code &&
          prev.courseTitle === suggested.title
        ) {
          return { ...prev, courseCode: "", courseTitle: "" };
        }
        return prev;
      });
      setSuggested(null);
      return;
    }
    const s = subjects.find((x) => x.id === nextId);
    if (!s) return;
    setSuggested({ code: s.courseCode, title: s.title });
    const reused = colorKeyForCourse(existing, s.courseCode);
    setValues((prev) => ({
      ...prev,
      courseCode: s.courseCode,
      courseTitle: s.title,
      colorKey:
        reused ??
        (usedColorKeysForOthers(existing, s.courseCode, initial?.id).includes(
          prev.colorKey,
        )
          ? suggestUniqueColorKey(
              usedColorKeysForOthers(existing, s.courseCode, initial?.id),
            )
          : prev.colorKey),
    }));
  }

  function validate(v: ScheduleFormValues) {
    const errs: Partial<Record<keyof ScheduleFormValues, string>> = {};
    if (!v.courseCode.trim()) errs.courseCode = "Course code is required.";
    if (!v.courseTitle.trim()) errs.courseTitle = "Course title is required.";
    if (!v.startTime) errs.startTime = "Start time is required.";
    if (!v.endTime) errs.endTime = "End time is required.";
    if (!v.location.trim()) errs.location = "Room / location is required.";
    if (!isScheduleColorKey(v.colorKey)) {
      errs.colorKey = "Pick a color.";
    }
    if (v.startTime && v.endTime && !isEndAfterStart(v.startTime, v.endTime)) {
      errs.endTime = "End time must be later than start time.";
    }
    // HOW: Same createScheduleClassSchema the server uses. Adds length messages; keeps messages above.
    const schemaCheck = createScheduleClassSchema.safeParse({
      courseCode: v.courseCode,
      courseTitle: v.courseTitle,
      dayOfWeek: v.dayOfWeek,
      startTime: v.startTime,
      endTime: v.endTime,
      location: v.location,
      mode: v.mode,
      colorKey: v.colorKey,
    });
    if (!schemaCheck.success) {
      for (const [key, message] of Object.entries(
        zodFieldErrors(schemaCheck.error),
      )) {
        if (!(key in errs)) errs[key as keyof ScheduleFormValues] = message;
      }
    }
    const conflict = findOverlapConflict(
      {
        dayOfWeek: v.dayOfWeek,
        startTime: v.startTime,
        endTime: v.endTime,
        excludeId: initial?.id,
      },
      existing,
    );
    if (conflict) {
      errs.startTime = `Overlaps with ${conflict.courseCode} — ${conflict.courseTitle} (${conflict.startTime}–${conflict.endTime}).`;
    }
    const taken = usedColorKeysForOthers(
      existing,
      v.courseCode,
      initial?.id,
    );
    if (taken.includes(v.colorKey)) {
      errs.colorKey = "Color already used by another subject. Pick another.";
    }
    return errs;
  }

  const takenKeys = React.useMemo(
    () =>
      new Set(
        usedColorKeysForOthers(existing, values.courseCode, initial?.id),
      ),
    [existing, values.courseCode, initial?.id],
  );

  // WHAT: Typing a known course code reuses that subject's color.
  React.useEffect(() => {
    if (!open || mode !== "add") return;
    const reused = colorKeyForCourse(existing, values.courseCode);
    if (!reused) return;
    setValues((prev) =>
      prev.colorKey === reused ? prev : { ...prev, colorKey: reused },
    );
  }, [open, mode, existing, values.courseCode]);

  const [discardOpen, setDiscardOpen] = React.useState(false);

  const requestClose = React.useCallback(() => {
    if (saving) return;
    if (dirty) {
      setDiscardOpen(true);
      return;
    }
    onClose();
  }, [dirty, onClose, saving]);

  async function handleSave() {
    setSubmitted(true);
    const errs = validate(values);
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;
    await onSave({
      ...values,
      courseCode: values.courseCode.trim(),
      courseTitle: values.courseTitle.trim(),
      location: values.location.trim(),
    });
  }

  const [isNarrow, setIsNarrow] = React.useState(false);
  React.useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const sync = () => setIsNarrow(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  React.useEffect(() => {
    if (!open || saving) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") requestClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, requestClose, saving]);

  if (!open) return null;

  const title = mode === "add" ? "Add Class" : "Edit Class";
  const liveErrs = validate(values);
  const schedLocks = getSequentialLocks([
    { key: "courseCode", label: "Course code", valid: !liveErrs.courseCode },
    { key: "courseTitle", label: "Course title", valid: !liveErrs.courseTitle },
    { key: "colorKey", label: "Color", valid: !liveErrs.colorKey },
    { key: "dayOfWeek", label: "Day", valid: !liveErrs.dayOfWeek },
    { key: "startTime", label: "Start time", valid: !liveErrs.startTime },
    { key: "endTime", label: "End time", valid: !liveErrs.endTime },
    { key: "location", label: "Location", valid: !liveErrs.location },
  ] as const);
  const show = (key: keyof ScheduleFormValues) =>
    submitted ? fieldErrors[key] : undefined;

  /** WHAT: Shared compact select matching core 48px Input height. */
  const selectClass = compactSelectClass;

  return (
    <div data-slot="gs-schedule-class-form" className="fixed inset-0 z-50">
      <Backdrop onDismiss={requestClose} />
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-3 sm:p-4">
        <div
          className={cn(
            "pointer-events-auto flex min-h-0 w-full flex-col",
            "max-h-[min(90dvh,720px)] max-w-[min(100%,var(--gs-modal-max),32rem)]",
          )}
        >
          <Modal
            variant={isNarrow ? "Mobile" : "Desktop"}
            className="max-h-full max-w-[min(100%,var(--gs-modal-max))] overflow-hidden"
            title={title}
            description="Pick a subject to suggest code and title, or type your own."
            onClose={requestClose}
            hasFooter={false}
            headerActions={
              <>
                {/* WHAT: Cancel + Save in header top-right (beside close). */}
                <Button
                  variant="Secondary"
                  size="sm"
                  onClick={requestClose}
                  disabled={saving}
                >
                  Cancel
                </Button>
                <Button
                  variant="Primary"
                  size="sm"
                  onClick={() => void handleSave()}
                  disabled={saving}
                >
                  {saving ? "Saving…" : "Save"}
                </Button>
              </>
            }
          >
            <div className="flex w-full flex-col gap-space-3 py-space-3">
              {error ? (
                <p className="text-ui text-status-error" role="alert">
                  {error}
                </p>
              ) : null}

              {/* WHAT: Suggest from existing subjects; Custom = free type code/title. */}
              <div className="flex w-full flex-col gap-space-1">
                <label htmlFor="gs-schedule-subject" className={labelClass}>
                  Subject
                </label>
                <div className="relative w-full min-w-0">
                  <select
                    id="gs-schedule-subject"
                    className={selectClass}
                    value={subjectPick}
                    onChange={(e) => handleSubjectPick(e.target.value)}
                  >
                    <option value={CUSTOM_VALUE}>Custom — type your own</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.courseCode} — {s.title}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="text-ui-sm text-text-muted">
                  Choosing a subject fills course code and title (you can still
                  edit them).
                </p>
              </div>

              <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-[8.5rem_1fr]">
                <FormField
                  label="Course code"
                  required
                  hasHelper={false}
                  error={show("courseCode")}
                  inputProps={{
                    value: values.courseCode,
                    onChange: (e) => setField("courseCode", e.target.value),
                    placeholder: FIELD_PLACEHOLDERS.scheduleCode,
                    autoComplete: "off",
                  }}
                />
                <FormField
                  label="Course title"
                  required
                  hasHelper={false}
                  error={show("courseTitle")}
                  inputProps={{
                    disabled: schedLocks.disabled.courseTitle,
                    tooltip: schedLocks.reason.courseTitle,
                    value: values.courseTitle,
                    onChange: (e) => setField("courseTitle", e.target.value),
                    placeholder: FIELD_PLACEHOLDERS.scheduleTitle,
                    autoComplete: "off",
                  }}
                />
              </div>

              {/* SCREEN: 15 single-color swatches; taken colors disabled for other subjects. */}
              <fieldset className="flex w-full flex-col gap-space-2">
                <legend
                  className={cn(
                    "flex w-full items-center justify-between gap-space-2",
                    labelClass,
                  )}
                >
                  <span>
                    Color <span className="text-status-error">*</span>
                  </span>
                </legend>
                <div
                  role="listbox"
                  aria-label="Subject color"
                  className="flex w-full flex-wrap gap-space-2"
                >
                  {SCHEDULE_COLOR_PALETTE.map((c) => {
                    const taken = takenKeys.has(c.key);
                    const selected = values.colorKey === c.key;
                    const disabled = taken && !selected;
                    return (
                      <button
                        key={c.key}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        aria-label={
                          disabled
                            ? `${c.label} (used by another subject)`
                            : c.label
                        }
                        title={
                          disabled
                            ? `${c.label} — already used`
                            : c.label
                        }
                        disabled={disabled}
                        onClick={() => setField("colorKey", c.key)}
                        className={cn(
                          "flex size-9 items-center justify-center rounded-full border-2 outline-none transition-shadow",
                          "focus-visible:ring-2 focus-visible:ring-border-focus",
                          selected
                            ? "border-border-focus shadow-[0_0_0_2px_var(--focus-ring-glow)]"
                            : "border-border-subtle",
                          disabled && "cursor-not-allowed opacity-35",
                        )}
                      >
                        <span
                          className="size-6 rounded-full border border-border-subtle"
                          style={{ backgroundColor: c.swatchCss }}
                          aria-hidden
                        />
                      </button>
                    );
                  })}
                </div>
                {show("colorKey") ? (
                  <p className="text-ui text-status-error" role="alert">
                    {show("colorKey")}
                  </p>
                ) : (
                  <p className="text-ui-sm text-text-muted">
                    Each subject needs its own color. Same course reuses its
                    color.
                  </p>
                )}
              </fieldset>

              <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <label htmlFor="gs-schedule-day" className={labelClass}>
                    Day <span className="text-status-error">*</span>
                  </label>
                  <div className="relative w-full min-w-0">
                    <select
                      id="gs-schedule-day"
                      disabled={schedLocks.disabled.dayOfWeek}
                      title={schedLocks.reason.dayOfWeek}
                      className={cn(
                        selectClass,
                        "disabled:cursor-not-allowed disabled:opacity-45",
                      )}
                      value={values.dayOfWeek}
                      onChange={(e) =>
                        setField(
                          "dayOfWeek",
                          Number(e.target.value) as ScheduleDayOfWeek,
                        )
                      }
                    >
                      {([1, 2, 3, 4, 5, 6, 7] as ScheduleDayOfWeek[]).map((d) => (
                        <option key={d} value={d}>
                          {SCHEDULE_DAY_FULL[d]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <FormField
                  label="Start time"
                  required
                  hasHelper={false}
                  error={show("startTime")}
                  className="[&_[data-slot=gs-input]]:min-w-0 [&_[data-slot=gs-input]]:pr-1"
                  inputProps={{
                    type: "time",
                    disabled: schedLocks.disabled.startTime,
                    tooltip: schedLocks.reason.startTime,
                    value: values.startTime,
                    onChange: (e) => setField("startTime", e.target.value),
                  }}
                />
                <FormField
                  label="End time"
                  required
                  hasHelper={false}
                  error={show("endTime")}
                  className="[&_[data-slot=gs-input]]:min-w-0 [&_[data-slot=gs-input]]:pr-1"
                  inputProps={{
                    type: "time",
                    disabled: schedLocks.disabled.endTime,
                    tooltip: schedLocks.reason.endTime,
                    value: values.endTime,
                    onChange: (e) => setField("endTime", e.target.value),
                  }}
                />
              </div>

              <FormField
                label="Room / location"
                required
                hasHelper={false}
                error={show("location")}
                inputProps={{
                  value: values.location,
                  onChange: (e) => setField("location", e.target.value),
                  placeholder: FIELD_PLACEHOLDERS.scheduleRoom,
                  autoComplete: "off",
                }}
              />

              {/* WHAT: Laboratory or Lecture side-by-side checkmark selector matching Mode below. RISK: Low. */}
              <fieldset className="flex w-full flex-col gap-2">
                <legend
                  className={cn(
                    "mb-2 flex w-full items-center justify-between gap-2 text-sm font-medium leading-5 text-white",
                  )}
                >
                  <span>
                    Laboratory or Lecture{" "}
                    <span className="text-[#f87171]">*</span>
                  </span>
                </legend>
                <div className="grid w-full grid-cols-2 gap-3">
                  {(
                    [
                      { value: "LABORATORY", label: "Laboratory" },
                      { value: "LECTURE", label: "Lecture" },
                    ] as const
                  ).map((opt) => {
                    const checked = values.classType === opt.value;
                    return (
                      <label
                        key={opt.value}
                        className={cn(
                          "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-[14px] border px-3 text-sm font-medium transition-colors",
                          checked
                            ? "border-accent-primary bg-accent-primary/18 text-white"
                            : "border-[var(--glass-input-border)] bg-[var(--glass-input-bg)] text-white/80 hover:border-white/35 hover:text-white",
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => setField("classType", opt.value)}
                          className="sr-only"
                        />
                        <span
                          aria-hidden
                          className={cn(
                            "flex size-5 shrink-0 items-center justify-center rounded-[6px] border transition-colors",
                            checked
                              ? "border-accent-primary bg-accent-primary text-white"
                              : "border-white/35 bg-white/5 text-transparent",
                          )}
                        >
                          <Check className="size-3.5" strokeWidth={2.5} />
                        </span>
                        <span className="truncate">{opt.label}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              {/* WHAT: Mode side-by-side checkmark selector aligned identically to Laboratory or Lecture above. RISK: Low. */}
              <fieldset className="flex w-full flex-col gap-2">
                <legend
                  className={cn(
                    "mb-2 flex w-full items-center justify-between gap-2 text-sm font-medium leading-5 text-white",
                  )}
                >
                  <span>
                    Mode <span className="text-[#f87171]">*</span>
                  </span>
                </legend>
                <div className="grid w-full grid-cols-2 gap-3">
                  {(
                    [
                      { value: "FACE_TO_FACE", label: "Face-to-face" },
                      { value: "ONLINE", label: "Online" },
                    ] as const
                  ).map((opt) => {
                    const checked = values.mode === opt.value;
                    return (
                      <label
                        key={opt.value}
                        className={cn(
                          "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-[14px] border px-3 text-sm font-medium transition-colors",
                          checked
                            ? "border-accent-primary bg-accent-primary/18 text-white"
                            : "border-[var(--glass-input-border)] bg-[var(--glass-input-bg)] text-white/80 hover:border-white/35 hover:text-white",
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => setField("mode", opt.value)}
                          className="sr-only"
                        />
                        <span
                          aria-hidden
                          className={cn(
                            "flex size-5 shrink-0 items-center justify-center rounded-[6px] border transition-colors",
                            checked
                              ? "border-accent-primary bg-accent-primary text-white"
                              : "border-white/35 bg-white/5 text-transparent",
                          )}
                        >
                          <Check className="size-3.5" strokeWidth={2.5} />
                        </span>
                        <span className="truncate">{opt.label}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            </div>
          </Modal>
        </div>
      </div>
      <DeleteConfirmDialog
        open={discardOpen}
        onOpenChange={setDiscardOpen}
        title="Discard unsaved changes?"
        description="Your edits to this class have not been saved yet."
        confirmLabel="Discard changes"
        onConfirm={() => {
          onClose();
        }}
      />
    </div>
  );
}
