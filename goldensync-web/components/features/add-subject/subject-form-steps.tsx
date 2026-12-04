"use client";

// WHAT: Steps 1–5 fields inside Add Subject (Basics → Policies).
// HOW: Parent owns `step` and Next/Back; this file only renders the active step.
// EDIT: Add fields per step here; validation gates live in add-subject-modal.

/**
 * SubjectFormSteps — Add Subject Steps 1–5 (Figma `90:5086`+, UI-075/076).
 * FLOW: after PDF Complete or Manual → Step1…Step5 → Confirm.
 * RULE: FlaggedField for doubtful PDF values; validation disables Confirm.
 */

import * as React from "react";

import { FlaggedField } from "@/components/core/flagged-field";
import { FormField } from "@/components/core/form-field";
import { Stepper, type StepperStep } from "@/components/core/stepper";
import { Textarea } from "@/components/core/textarea";
import { goldenSyncSeed } from "@/data/seed";
import type { FacultyTitle } from "@/lib/domain/faculty";
import { zodFieldErrors } from "@/lib/validation/form-errors";
import { facultyInputSchema, subjectBasicsSchema } from "@/lib/validation/subject";
import { compactSelectClass } from "@/lib/ui/compact-field";
import { getSequentialLocks } from "@/lib/validation/sequential-form";
import { FIELD_PLACEHOLDERS } from "@/lib/ui/field-placeholders";

export type SubjectFormStepIndex = 1 | 2 | 3 | 4 | 5;

export interface SubjectFormValues {
  code: string;
  title: string;
  units: string;
  prerequisite: string;
  effectivity: string;
  peos: string;
  pos: string;
  grading: string;
  policies: string;
  facultyTitle: FacultyTitle;
  facultyName: string;
  facultyCollege: string;
  facultyConsultation: string;
  estimatedContactHours: string;
}

export interface SubjectFormStepsProps {
  step: SubjectFormStepIndex;
  values: SubjectFormValues;
  onChange: (patch: Partial<SubjectFormValues>) => void;
  /** PDF path shows FlaggedField on prerequisite. */
  fromPdf?: boolean;
  showValidation?: boolean;
}

const STEP_META: { id: string; label: string }[] = [
  { id: "1", label: "Basics" },
  { id: "2", label: "Outcomes" },
  { id: "3", label: "Plan" },
  { id: "4", label: "Grading" },
  { id: "5", label: "Policies" },
];

/** Default form values from seed / empty manual. */
// WHAT: Starting values for the form — empty manual vs PDF demo seed.
// NOT SURE: Live PDF path in modal may bypass seed defaults and use ingest draft only.
export function defaultSubjectFormValues(
  fromPdf: boolean,
): SubjectFormValues {
  if (!fromPdf) {
    return {
      code: "",
      title: "",
      units: "3",
      prerequisite: "",
      effectivity: "",
      peos: "",
      pos: "",
      grading: "",
      policies: "",
      facultyTitle: "",
      facultyName: "",
      facultyCollege: "",
      facultyConsultation: "",
      estimatedContactHours: "",
    };
  }
  const d = goldenSyncSeed.activeSubject;
  const c = goldenSyncSeed.subjects[0]!;
  return {
    code: c.code,
    title: c.title,
    units: String(c.units),
    prerequisite: d.prerequisite,
    effectivity: d.effectivity,
    peos: d.peos.join(", "),
    pos: d.pos.join(", "),
    grading: d.gradingBlurb,
    policies: d.policiesBlurb,
    facultyTitle: "",
    facultyName: d.facultyBlurb,
    facultyCollege: "",
    facultyConsultation: "",
    estimatedContactHours: "54",
  };
}

// WHAT: Runs the shared Add Subject schemas on the typed values; returns the first message per field.
// HOW: basics = step 1 (code, title, units, prerequisite, effectivity); faculty = step 5 instructor fields.
// EDIT: Rules live in lib/validation/subject.ts. KEEP: Used by the modal before Next and before Create.
// RISK: Low
export function validateSubjectForm(values: SubjectFormValues): {
  basics: Record<string, string>;
  faculty: Record<string, string>;
} {
  const basics = subjectBasicsSchema.safeParse({
    courseCode: values.code,
    title: values.title,
    units: values.units,
    prerequisite: values.prerequisite,
    effectivity: values.effectivity,
  });
  const hoursTrim = values.estimatedContactHours.trim();
  const faculty = facultyInputSchema.safeParse({
    title: values.facultyTitle,
    name: values.facultyName,
    college: values.facultyCollege,
    consultation: values.facultyConsultation,
    estimatedContactHours: hoursTrim === "" ? null : Number(hoursTrim),
  });
  return {
    basics: basics.success ? {} : zodFieldErrors(basics.error),
    faculty: faculty.success ? {} : zodFieldErrors(faculty.error),
  };
}

/** Build Stepper states for current step index. */
function toStepperSteps(step: SubjectFormStepIndex): StepperStep[] {
  return STEP_META.map((s, i) => {
    const n = (i + 1) as SubjectFormStepIndex;
    let state: StepperStep["state"] = "Upcoming";
    if (n < step) state = "Done";
    if (n === step) state = "Active";
    return { id: s.id, label: s.label, state };
  });
}

/**
 * Multi-step subject form body — parent owns step index + Confirm.
 */
export function SubjectFormSteps({
  step,
  values,
  onChange,
  fromPdf = false,
  showValidation = false,
}: SubjectFormStepsProps) {
  const set = (key: keyof SubjectFormValues) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      onChange({ [key]: e.target.value });
  /** Errors show after blur, or for all fields after Next/Create is tried (showValidation). */
  const [touched, setTouched] = React.useState<Record<string, boolean>>({});
  const markTouched = (key: string) =>
    setTouched((prev) => ({ ...prev, [key]: true }));
  const errs = validateSubjectForm(values);
  const showErr = (key: string, message: string | undefined) =>
    showValidation || touched[key] ? message : undefined;

  const basicsLocks = getSequentialLocks([
    { key: "code", label: "Subject code", valid: !errs.basics.courseCode },
    { key: "title", label: "Title", valid: !errs.basics.title },
    { key: "units", label: "Units", valid: !errs.basics.units },
    { key: "optional", label: "Optional details", required: false, valid: true },
  ] as const);

  return (
    <div
      data-slot="gs-subject-form-steps"
      className="flex w-full flex-col gap-space-6"
    >
      <Stepper steps={toStepperSteps(step)} className="w-full" />

      {step === 1 ? (
        <div className="flex w-full flex-col gap-space-4">
          <FormField
            label="Subject code"
            required
            error={showErr("code", errs.basics.courseCode)}
            inputProps={{
              value: values.code,
              onChange: set("code"),
              onBlur: () => markTouched("code"),
              placeholder: FIELD_PLACEHOLDERS.subjectCode,
            }}
          />
          <FormField
            label="Title"
            required
            error={
              basicsLocks.disabled.title
                ? undefined
                : showErr("title", errs.basics.title)
            }
            inputProps={{
              disabled: basicsLocks.disabled.title,
              tooltip: basicsLocks.reason.title,
              value: values.title,
              onChange: set("title"),
              onBlur: () => markTouched("title"),
              placeholder: FIELD_PLACEHOLDERS.subjectTitle,
            }}
          />
          <FormField
            label="Units"
            required
            error={
              basicsLocks.disabled.units
                ? undefined
                : showErr("units", errs.basics.units)
            }
            inputProps={{
              disabled: basicsLocks.disabled.units,
              tooltip: basicsLocks.reason.units,
              value: values.units,
              onChange: set("units"),
              onBlur: () => markTouched("units"),
              inputMode: "numeric",
              placeholder: FIELD_PLACEHOLDERS.units,
            }}
          />
          {fromPdf ? (
            <FlaggedField
              label="Prerequisite"
              value={values.prerequisite}
              onChange={set("prerequisite")}
              placeholder={FIELD_PLACEHOLDERS.prerequisite}
            />
          ) : (
            <FormField
              label="Prerequisite"
              error={showErr("prerequisite", errs.basics.prerequisite)}
              inputProps={{
                disabled: basicsLocks.disabled.optional,
                tooltip: basicsLocks.reason.optional,
                value: values.prerequisite,
                onChange: set("prerequisite"),
                onBlur: () => markTouched("prerequisite"),
                placeholder: FIELD_PLACEHOLDERS.prerequisite,
              }}
            />
          )}
          <FormField
            label="Effectivity"
            error={showErr("effectivity", errs.basics.effectivity)}
            inputProps={{
              disabled: basicsLocks.disabled.optional,
              tooltip: basicsLocks.reason.optional,
              value: values.effectivity,
              onChange: set("effectivity"),
              onBlur: () => markTouched("effectivity"),
              placeholder: FIELD_PLACEHOLDERS.effectivity,
            }}
          />
        </div>
      ) : null}

      {step === 2 ? (
        <div className="flex w-full flex-col gap-space-4">
          <label className="flex w-full flex-col gap-space-2">
            <span className="text-ui font-medium text-text-secondary">
              PEOs
            </span>
            <Textarea
              value={values.peos}
              onChange={set("peos")}
              placeholder={FIELD_PLACEHOLDERS.peos}
            />
          </label>
          <label className="flex w-full flex-col gap-space-2">
            <span className="text-ui font-medium text-text-secondary">
              POs
            </span>
            <Textarea
              value={values.pos}
              onChange={set("pos")}
              placeholder={FIELD_PLACEHOLDERS.pos}
            />
          </label>
        </div>
      ) : null}

      {/* WHAT: Step 3 is informational — Checklist Plan weeks come from PDF later. */}
      {step === 3 ? (
        <p className="text-body-sm text-text-muted">
          Checklist Plan weeks sync from the PDF. Edit weeks after
          the subject is created.
        </p>
      ) : null}

      {step === 4 ? (
        <div className="flex w-full flex-col gap-space-2">
          <p className="text-body-sm font-medium text-text-secondary">
            Grading
          </p>
          <p className="text-body-sm text-text-muted">
            When the PDF has a usable Part IV grading template, Sync saves that.
            If the section is missing or cannot be parsed, a default template
            (grade status, equivalents, and CO weights) is applied on create.
            Refine it anytime under{" "}
            <span className="text-text-secondary">
              Grade Calculator → Grading System
            </span>
            .
          </p>
        </div>
      ) : null}

      {step === 5 ? (
        <div className="flex w-full flex-col gap-space-4">
          <label className="flex w-full flex-col gap-space-2">
            <span className="text-ui font-medium text-text-secondary">
              Policies
            </span>
            <Textarea
              value={values.policies}
              onChange={set("policies")}
              placeholder={FIELD_PLACEHOLDERS.policies}
            />
          </label>
          {/* WHAT: Fluid label column under Figma-ish 110px share. EDIT: minmax %. RISK: Low */}
          <div className="grid grid-cols-1 items-start gap-space-3 sm:grid-cols-[minmax(5rem,28%)_minmax(0,1fr)]">
            <label className="flex min-w-0 flex-col gap-space-1">
              <span className="text-ui font-medium text-text-secondary">
                Title
              </span>
              <select
                value={values.facultyTitle}
                onChange={(e) =>
                  onChange({
                    facultyTitle: e.target.value as FacultyTitle,
                  })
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
              error={showErr("facultyName", errs.faculty.name)}
              inputProps={{
                value: values.facultyName,
                onChange: set("facultyName"),
                onBlur: () => markTouched("facultyName"),
                placeholder: FIELD_PLACEHOLDERS.instructorName,
              }}
            />
          </div>
          <FormField
            label="College"
            error={showErr("facultyCollege", errs.faculty.college)}
            inputProps={{
              value: values.facultyCollege,
              onChange: set("facultyCollege"),
              onBlur: () => markTouched("facultyCollege"),
              placeholder: FIELD_PLACEHOLDERS.college,
            }}
          />
          <FormField
            label="Consultation time"
            error={showErr("facultyConsultation", errs.faculty.consultation)}
            inputProps={{
              value: values.facultyConsultation,
              onChange: set("facultyConsultation"),
              onBlur: () => markTouched("facultyConsultation"),
              placeholder: FIELD_PLACEHOLDERS.consultationTime,
            }}
          />
          <FormField
            label="Estimated contact hours"
            helper="Remaining hours count down with the semester calendar."
            error={showErr("estimatedContactHours", errs.faculty.estimatedContactHours)}
            inputProps={{
              type: "number",
              min: 0,
              value: values.estimatedContactHours,
              onChange: set("estimatedContactHours"),
              onBlur: () => markTouched("estimatedContactHours"),
              placeholder: FIELD_PLACEHOLDERS.contactHours,
            }}
          />
        </div>
      ) : null}
    </div>
  );
}
