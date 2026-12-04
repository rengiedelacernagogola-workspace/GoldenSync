"use client";

// WHAT: Modal to edit dashboard subject card fields (not full syllabus).
// SCREEN: Subject grid card → Edit opens centered modal over backdrop.
// HOW: Local form state; Save calls patchSubject; Trash → type course code → deleteSubject.
// EDIT: cardEditValuesFromDetail builds initial state from list/detail DTOs.
// RISK: Validates title/units/hours client-side; API may return other errors.

/**
 * SubjectCardEditModal — edit card fields (title, prereq, faculty, hours…).
 * FLOW: Dashboard card Edit → PATCH /api/subjects/:id → refresh grid.
 * FLOW: Trash → type course code → DELETE /api/subjects/:id (soft-archive).
 */

import { Trash2 } from "lucide-react";
import * as React from "react";

import { Backdrop } from "@/components/core/backdrop";
import { Banner } from "@/components/core/banner";
import { Button } from "@/components/core/button";
import { FormField } from "@/components/core/form-field";
import { Modal } from "@/components/core/modal";
import { ApiClientError } from "@/lib/api/client";
import { zodFieldErrors } from "@/lib/validation/form-errors";
import { getSequentialLocks } from "@/lib/validation/sequential-form";
import { patchSubjectSchema } from "@/lib/validation/subject";
import { deleteSubject, patchSubject } from "@/lib/api/subjects";
import {
  courseCodeMatches,
  normalizeCourseCode,
} from "@/lib/domain/course-code";
import {
  parseFaculty,
  serializeFaculty,
  type FacultyInfo,
  type FacultyTitle,
} from "@/lib/domain/faculty";
import { compactSelectClass, fieldLabelClass } from "@/lib/ui/compact-field";
import { FIELD_PLACEHOLDERS } from "@/lib/ui/field-placeholders";

export type SubjectCardEditValues = {
  title: string;
  units: string;
  prerequisite: string;
  effectivity: string;
  /** "MAJOR" | "MINOR" | "" (not set). */
  fieldOfStudy: string;
  faculty: FacultyInfo;
};

export interface SubjectCardEditModalProps {
  open?: boolean;
  subjectId: string;
  courseCode: string;
  initial: SubjectCardEditValues;
  onClose?: () => void;
  onSaved?: () => void;
  /** Called after successful soft-delete (parent refreshes grid). */
  onDeleted?: () => void;
}

export function SubjectCardEditModal({
  open = false,
  subjectId,
  courseCode,
  initial,
  onClose,
  onSaved,
  onDeleted,
}: SubjectCardEditModalProps) {
  const [title, setTitle] = React.useState(initial.title);
  const [units, setUnits] = React.useState(initial.units);
  const [prerequisite, setPrerequisite] = React.useState(initial.prerequisite);
  const [effectivity, setEffectivity] = React.useState(initial.effectivity);
  const [fieldOfStudy, setFieldOfStudy] = React.useState(initial.fieldOfStudy);
  const [facultyTitle, setFacultyTitle] = React.useState<FacultyTitle>(
    initial.faculty.title,
  );
  const [facultyName, setFacultyName] = React.useState(initial.faculty.name);
  const [college, setCollege] = React.useState(initial.faculty.college);
  const [consultation, setConsultation] = React.useState(
    initial.faculty.consultation,
  );
  const [hours, setHours] = React.useState(
    initial.faculty.estimatedContactHours != null
      ? String(initial.faculty.estimatedContactHours)
      : "",
  );
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  /** editing = card fields; confirmingDelete = type course code to delete. */
  const [mode, setMode] = React.useState<"editing" | "confirmingDelete">(
    "editing",
  );
  const [confirmCode, setConfirmCode] = React.useState("");
  const [deleting, setDeleting] = React.useState(false);
  /** Errors show after a field is blurred, or for all fields after Save is tried. */
  const [touched, setTouched] = React.useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = React.useState(false);

  const codeMatches = courseCodeMatches(
    courseCode,
    normalizeCourseCode(courseCode),
    confirmCode,
  );

  // HOW: Reset form from `initial` whenever modal opens (async tick avoids sync flush issues).
  React.useEffect(() => {
    if (!open) return;
    const handle = window.setTimeout(() => {
      setTitle(initial.title);
      setUnits(initial.units);
      setPrerequisite(initial.prerequisite);
      setEffectivity(initial.effectivity);
      setFieldOfStudy(initial.fieldOfStudy);
      setFacultyTitle(initial.faculty.title);
      setFacultyName(initial.faculty.name);
      setCollege(initial.faculty.college);
      setConsultation(initial.faculty.consultation);
      setHours(
        initial.faculty.estimatedContactHours != null
          ? String(initial.faculty.estimatedContactHours)
          : "",
      );
      setError(null);
      setTouched({});
      setSubmitted(false);
      setMode("editing");
      setConfirmCode("");
      setDeleting(false);
    }, 0);
    return () => window.clearTimeout(handle);
  }, [open, initial]);

  if (!open) return null;

  // HOW: Same shared schema as the server (patchSubjectSchema). Errors show after blur or submit.
  const unitsNum = Number(units);
  const hoursTrim = hours.trim();
  const hoursNum = hoursTrim === "" ? null : Number(hoursTrim);
  const validation = patchSubjectSchema.safeParse({
    title,
    units: unitsNum,
    prerequisite: prerequisite.trim() || null,
    effectivity: effectivity.trim() || null,
    fieldOfStudy: fieldOfStudy === "" ? null : fieldOfStudy,
    faculty: {
      title: facultyTitle,
      name: facultyName,
      college,
      consultation,
      estimatedContactHours: hoursNum,
    },
  });
  const fieldErrors = validation.success ? {} : zodFieldErrors(validation.error);
  const editLocks = getSequentialLocks([
    { key: "title", label: "Subject name", valid: !fieldErrors.title },
    { key: "units", label: "Units", valid: !fieldErrors.units },
    { key: "rest", label: "Details", required: false, valid: true },
  ] as const);
  const fieldError = (key: string) =>
    submitted || touched[key] ? fieldErrors[key] : undefined;
  const markTouched = (key: string) =>
    setTouched((prev) => ({ ...prev, [key]: true }));

  async function handleSave() {
    setError(null);
    setSubmitted(true);
    if (!validation.success) return;

    const faculty = serializeFaculty({
      title: facultyTitle,
      name: facultyName,
      college,
      consultation,
      estimatedContactHours: hoursNum,
    });

    setSaving(true);
    try {
      await patchSubject(subjectId, {
        title: title.trim(),
        units: unitsNum,
        prerequisite: prerequisite.trim() || null,
        effectivity: effectivity.trim() || null,
        fieldOfStudy: fieldOfStudy === "MAJOR" || fieldOfStudy === "MINOR" ? fieldOfStudy : null,
        faculty,
      });
      onSaved?.();
      onClose?.();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Could not save subject details.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!codeMatches || deleting) return;
    setError(null);
    setDeleting(true);
    try {
      await deleteSubject(subjectId, confirmCode.trim());
      onDeleted?.();
      onClose?.();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Could not delete subject.",
      );
    } finally {
      setDeleting(false);
    }
  }

  const confirming = mode === "confirmingDelete";

  return (
    <div data-slot="gs-subject-card-edit-modal" className="fixed inset-0 z-50">
      <Backdrop onDismiss={onClose} />
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-space-4">
        <div className="pointer-events-auto w-full max-w-lg">
          <Modal
            title={confirming ? `Delete ${courseCode}` : `Edit ${courseCode}`}
            description={
              confirming
                ? `This removes the subject from your semester. Type ${courseCode} to confirm.`
                : "Update details shown on the subject card."
            }
            centerHeader
            onClose={onClose}
            headerActions={
              confirming ? null : (
                <Button
                  type="button"
                  variant="IconOnly"
                  size="md"
                  aria-label="Delete subject"
                  title="Delete subject"
                  className="text-text-muted hover:text-status-error"
                  onClick={() => {
                    setError(null);
                    setConfirmCode("");
                    setMode("confirmingDelete");
                  }}
                >
                  <Trash2 className="size-5 text-status-error" aria-hidden />
                </Button>
              )
            }
            footer={
              confirming ? (
                <>
                  <Button
                    variant="Secondary"
                    size="md"
                    disabled={deleting}
                    onClick={() => {
                      setError(null);
                      setConfirmCode("");
                      setMode("editing");
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="Destructive"
                    size="md"
                    disabled={!codeMatches || deleting}
                    onClick={() => void handleDelete()}
                  >
                    {deleting ? "Deleting…" : "Delete subject"}
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="Secondary" size="md" onClick={onClose}>
                    Cancel
                  </Button>
                  <Button
                    variant="Primary"
                    size="md"
                    disabled={saving}
                    onClick={() => void handleSave()}
                  >
                    {saving ? "Saving…" : "Save"}
                  </Button>
                </>
              )
            }
          >
            <div className="flex max-h-[65vh] w-full flex-col gap-space-3 overflow-y-auto">
              {error ? (
                <Banner
                  variant="Error"
                  message={error}
                  hasAction={false}
                  className="w-full"
                />
              ) : null}
              {confirming ? (
                <FormField
                  label={`Type ${courseCode} to confirm`}
                  required
                  inputProps={{
                    value: confirmCode,
                    placeholder: courseCode,
                    autoComplete: "off",
                    onChange: (e) => setConfirmCode(e.target.value),
                  }}
                />
              ) : (
                <>
                  <FormField
                    label="Subject name"
                    required
                    error={fieldError("title")}
                    inputProps={{
                      value: title,
                      placeholder: FIELD_PLACEHOLDERS.subjectTitle,
                      onChange: (e) => setTitle(e.target.value),
                      onBlur: () => markTouched("title"),
                    }}
                  />
                  <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-3">
                    <FormField
                      label="Units"
                      required
                      error={fieldError("units")}
                      inputProps={{
                        type: "number",
                        min: 0,
                        step: "0.5",
                        disabled: editLocks.disabled.units,
                        tooltip: editLocks.reason.units,
                        value: units,
                        placeholder: FIELD_PLACEHOLDERS.units,
                        onChange: (e) => setUnits(e.target.value),
                        onBlur: () => markTouched("units"),
                      }}
                    />
                    <label className="flex min-w-0 flex-col gap-1.5">
                      <span className={fieldLabelClass}>Field of study</span>
                      <select
                        value={fieldOfStudy}
                        disabled={editLocks.disabled.rest}
                        title={editLocks.reason.rest}
                        onChange={(e) => setFieldOfStudy(e.target.value)}
                        className={`${compactSelectClass} disabled:cursor-not-allowed disabled:opacity-45`}
                        aria-label="Field of study"
                      >
                        <option value="">—</option>
                        <option value="MAJOR">Major Subject</option>
                        <option value="MINOR">Minor Subject</option>
                      </select>
                    </label>
                    <FormField
                      label="Effectivity"
                      error={fieldError("effectivity")}
                      inputProps={{
                        disabled: editLocks.disabled.rest,
                        tooltip: editLocks.reason.rest,
                        value: effectivity,
                        placeholder: FIELD_PLACEHOLDERS.effectivity,
                        onChange: (e) => setEffectivity(e.target.value),
                        onBlur: () => markTouched("effectivity"),
                      }}
                    />
                  </div>
                  <FormField
                    label="Prerequisite"
                    error={fieldError("prerequisite")}
                    inputProps={{
                      value: prerequisite,
                      placeholder: FIELD_PLACEHOLDERS.prerequisite,
                      onChange: (e) => setPrerequisite(e.target.value),
                      onBlur: () => markTouched("prerequisite"),
                    }}
                  />
                  <div className="grid grid-cols-1 items-start gap-3 border-t border-border-subtle pt-3.5 sm:grid-cols-[minmax(5rem,26%)_minmax(0,1fr)]">
                    <label className="flex min-w-0 flex-col gap-1.5">
                      <span className={fieldLabelClass}>Title</span>
                      <select
                        value={facultyTitle}
                        onChange={(e) =>
                          setFacultyTitle(e.target.value as FacultyTitle)
                        }
                        className={compactSelectClass}
                        aria-label="Instructor title"
                      >
                        <option value="">—</option>
                        <option value="Mr">Mr</option>
                        <option value="Ms">Ms</option>
                      </select>
                    </label>
                    <FormField
                      label="Instructor name"
                      error={fieldError("faculty.name")}
                      inputProps={{
                        value: facultyName,
                        placeholder: FIELD_PLACEHOLDERS.instructorName,
                        onChange: (e) => setFacultyName(e.target.value),
                        onBlur: () => markTouched("faculty.name"),
                      }}
                    />
                  </div>
                  <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-[1fr_9rem]">
                    <FormField
                      label="College"
                      error={fieldError("faculty.college")}
                      inputProps={{
                        value: college,
                        placeholder: FIELD_PLACEHOLDERS.college,
                        onChange: (e) => setCollege(e.target.value),
                        onBlur: () => markTouched("faculty.college"),
                      }}
                    />
                    <FormField
                      label="Contact hours"
                      error={fieldError("faculty.estimatedContactHours")}
                      inputProps={{
                        type: "number",
                        min: 0,
                        step: "1",
                        value: hours,
                        placeholder: FIELD_PLACEHOLDERS.contactHours,
                        onChange: (e) => setHours(e.target.value),
                        onBlur: () =>
                          markTouched("faculty.estimatedContactHours"),
                      }}
                    />
                  </div>
                  <FormField
                    label="Consultation time"
                    error={fieldError("faculty.consultation")}
                    inputProps={{
                      value: consultation,
                      placeholder: FIELD_PLACEHOLDERS.consultationTime,
                      onChange: (e) => setConsultation(e.target.value),
                      onBlur: () => markTouched("faculty.consultation"),
                    }}
                  />
                </>
              )}
            </div>
          </Modal>
        </div>
      </div>
    </div>
  );
}

/** Build initial modal values from subject detail / list row. */
export function cardEditValuesFromDetail(input: {
  title: string;
  units: string | number;
  prerequisite?: string | null;
  effectivity?: string | null;
  fieldOfStudy?: string | null;
  faculty?: unknown;
}): SubjectCardEditValues {
  return {
    title: input.title,
    units: String(input.units),
    prerequisite: input.prerequisite ?? "",
    effectivity: input.effectivity ?? "",
    fieldOfStudy: input.fieldOfStudy ?? "",
    faculty: parseFaculty(input.faculty),
  };
}
