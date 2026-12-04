"use client";

// WHAT: Read-only course spec on Overview; Edit toggles inline fields + Save.
// SCREEN: Top card on subject Overview page.
// EDIT: Field list and PATCH payload live in saveAll() below.

/**
 * Overview Course specification — header Edit opens whole-card edit mode.
 * FLOW: view → Edit → all fields → Save (PATCH) / Cancel · Semester read-only.
 */

import * as React from "react";

import { Card, Input, Textarea } from "@/components/core";
import { CardEditReveal } from "@/components/features/shared/card-edit-reveal";
import { ApiClientError } from "@/lib/api/client";
import { patchSubject } from "@/lib/api/subjects";
import { zodFieldErrors } from "@/lib/validation/form-errors";
import { patchSubjectSchema } from "@/lib/validation/subject";
import {
  formatSplitHours,
  formatSplitUnits,
  parseOptionalNumber,
  parsePoliciesDoc,
  serializePoliciesDoc,
  totalContactHours,
  totalUnits,
} from "@/lib/domain/course-spec";
import {
  parseFaculty,
  serializeFaculty,
} from "@/lib/domain/faculty";
import { FIELD_PLACEHOLDERS } from "@/lib/ui/field-placeholders";
import { cn } from "@/lib/utils";

export type CourseSpecCardProps = {
  subjectId: string;
  live: boolean;
  /** Past semester — hide Edit / Save. */
  readOnly?: boolean;
  code: string;
  title: string;
  units: string;
  prerequisite: string;
  effectivity: string;
  semesterLabel: string;
  policies: unknown;
  faculty: unknown;
  onSaved?: () => void;
  onActivity?: (entry: {
    kind: "subject";
    title: string;
    detail: string;
  }) => void;
};

// WHAT: Show em dash when a spec field is empty in view mode.
// WHAT: True when a typed number is empty or zero/positive. parseOptionalNumber would silently drop a negative value.
// HOW: Used for the units and contact-hours inputs on this card.
// RISK: Low
function nonNegativeRaw(raw: string): boolean {
  return raw.trim() === "" || (Number.isFinite(Number(raw)) && Number(raw) >= 0);
}

function dash(value: string | null | undefined): string {
  const t = (value ?? "").trim();
  return t || "—";
}

function SpecLabel({ children }: { children: React.ReactNode }) {
  return <span className="text-body-sm text-text-muted">{children}</span>;
}

function SpecValue({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("text-body-sm text-text-primary", className)}>
      {children}
    </span>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid w-full min-w-0 grid-cols-1 items-start gap-space-1 md:grid-cols-[minmax(120px,180px)_minmax(0,1fr)] md:gap-space-4">
      <SpecLabel>{label}</SpecLabel>
      <div className="min-w-0 w-full">{children}</div>
    </div>
  );
}

/** Course specification card with whole-card Edit mode. */
export function CourseSpecCard({
  subjectId,
  live,
  readOnly = false,
  code,
  title,
  units,
  prerequisite,
  effectivity,
  semesterLabel,
  policies,
  faculty,
  onSaved,
  onActivity,
}: CourseSpecCardProps) {
  const doc = React.useMemo(() => parsePoliciesDoc(policies), [policies]);
  const facultyInfo = React.useMemo(() => parseFaculty(faculty), [faculty]);
  const spec = doc.courseSpec;

  const [editing, setEditing] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [draftCode, setDraftCode] = React.useState(code);
  const [draftTitle, setDraftTitle] = React.useState(title);
  const [draftLectureUnits, setDraftLectureUnits] = React.useState("");
  const [draftLabUnits, setDraftLabUnits] = React.useState("");
  const [draftPrereq, setDraftPrereq] = React.useState(prerequisite);
  const [draftCoreq, setDraftCoreq] = React.useState(spec.corequisite);
  const [draftLectureHours, setDraftLectureHours] = React.useState("");
  const [draftLabHours, setDraftLabHours] = React.useState("");
  const [draftEffectivity, setDraftEffectivity] = React.useState(effectivity);
  const [draftModality, setDraftModality] = React.useState(
    spec.learningModality,
  );
  const [draftResources, setDraftResources] = React.useState(
    spec.learningResources,
  );
  const [draftEvidence, setDraftEvidence] = React.useState(
    spec.outcomesBasedEvidence,
  );
  const [draftDescription, setDraftDescription] = React.useState(
    spec.courseDescription,
  );

  // WHAT: Copy props + parsed policies into draft state when user clicks Edit.
  // HOW: Shared patchSubjectSchema for code, name, units, prerequisite, effectivity; local check for negative numbers.
  // Errors show after blur, or for all fields after Save is tried.
  const [submitted, setSubmitted] = React.useState(false);
  const [touched, setTouched] = React.useState<Record<string, boolean>>({});
  const unitsSumDraft = totalUnits(
    parseOptionalNumber(draftLectureUnits),
    parseOptionalNumber(draftLabUnits),
  );
  const specCheck = patchSubjectSchema.safeParse({
    courseCode: draftCode.trim(),
    title: draftTitle.trim(),
    units: unitsSumDraft ?? undefined,
    prerequisite: draftPrereq.trim() || null,
    effectivity: draftEffectivity.trim() || null,
  });
  const specErrors: Record<string, string> = specCheck.success
    ? {}
    : zodFieldErrors(specCheck.error);
  if (!nonNegativeRaw(draftLectureUnits) || !nonNegativeRaw(draftLabUnits)) {
    if (!specErrors.units) specErrors.units = "Units cannot be negative.";
  }
  if (!nonNegativeRaw(draftLectureHours) || !nonNegativeRaw(draftLabHours)) {
    specErrors.hours = "Contact hours must be zero or a positive number.";
  }
  const specValid = Object.keys(specErrors).length === 0;
  const specError = (key: string) =>
    submitted || touched[key] ? specErrors[key] : undefined;
  const markSpecTouched = (key: string) =>
    setTouched((prev) => ({ ...prev, [key]: true }));
  const specMessages = Object.entries(specErrors)
    .filter(([key]) => submitted || touched[key])
    .map(([, message]) => message);

  function hydrateDrafts() {
    setDraftCode(code);
    setDraftTitle(title);
    setDraftLectureUnits(
      spec.lectureUnits != null ? String(spec.lectureUnits) : "",
    );
    setDraftLabUnits(spec.labUnits != null ? String(spec.labUnits) : "");
    setDraftPrereq(prerequisite);
    setDraftCoreq(spec.corequisite);
    setDraftLectureHours(
      spec.lectureHours != null ? String(spec.lectureHours) : "",
    );
    setDraftLabHours(spec.labHours != null ? String(spec.labHours) : "");
    setDraftEffectivity(effectivity);
    setDraftModality(spec.learningModality);
    setDraftResources(spec.learningResources);
    setDraftEvidence(spec.outcomesBasedEvidence);
    setDraftDescription(spec.courseDescription);
  }

  // RISK: beginEdit no-ops when !live — proto users only see sign-in hint.
  function beginEdit() {
    if (!live) return;
    setError(null);
    hydrateDrafts();
    setEditing(true);
  }

  function cancelEdit() {
    setEditing(false);
    setError(null);
  }

  async function saveAll() {
    if (!live) return;
    setSubmitted(true);
    if (!specValid) return;
    const nextCode = draftCode.trim();
    const nextTitle = draftTitle.trim();

    const lectureUnits = parseOptionalNumber(draftLectureUnits);
    const labUnits = parseOptionalNumber(draftLabUnits);
    const lectureHours = parseOptionalNumber(draftLectureHours);
    const labHours = parseOptionalNumber(draftLabHours);
    const hoursSum = totalContactHours(lectureHours, labHours);
    const unitsSum = totalUnits(lectureUnits, labUnits);

    const nextDoc = serializePoliciesDoc({
      classPolicies: doc.classPolicies,
      courseSpec: {
        lectureUnits,
        labUnits,
        corequisite: draftCoreq.trim(),
        lectureHours,
        labHours,
        learningModality: draftModality.trim(),
        learningResources: draftResources.trim(),
        outcomesBasedEvidence: draftEvidence.trim(),
        courseDescription: draftDescription.trim(),
      },
      outcomesSyllabus: doc.outcomesSyllabus,
    });

    setSaving(true);
    setError(null);
    try {
      await patchSubject(subjectId, {
        courseCode: nextCode,
        title: nextTitle,
        units: unitsSum != null ? unitsSum : units.trim() || "3",
        prerequisite: draftPrereq.trim() || null,
        effectivity: draftEffectivity.trim() || null,
        policies: nextDoc,
        faculty: serializeFaculty({
          ...facultyInfo,
          estimatedContactHours:
            hoursSum != null ? hoursSum : facultyInfo.estimatedContactHours,
        }),
      });
      setEditing(false);
      onSaved?.();
      onActivity?.({
        kind: "subject",
        title: "Course specification updated",
        detail: `${nextCode} — ${nextTitle}`,
      });
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Could not save course specification.",
      );
    } finally {
      setSaving(false);
    }
  }

  const unitsDisplay =
    spec.lectureUnits != null || spec.labUnits != null
      ? formatSplitUnits(spec.lectureUnits, spec.labUnits)
      : dash(units);

  const hoursDisplay = formatSplitHours(spec.lectureHours, spec.labHours);

  const headerAction =
    live && !readOnly ? (
      <CardEditReveal
        editing={editing}
        saving={saving}
        editAriaLabel="Edit course specification"
        onBeginEdit={beginEdit}
        onCancel={cancelEdit}
        onSave={() => void saveAll()}
      />
    ) : undefined;

  return (
    <Card
      title="Course specification"
      hasHeader
      hasHeaderBadge={Boolean(headerAction)}
      headerBadge={headerAction}
      className="w-full min-w-0 [&_[data-slot=gs-card-header]]:flex-row [&_[data-slot=gs-card-header]]:items-start [&_[data-slot=gs-card-header]]:justify-between [&_[data-slot=gs-card-header]>div]:w-auto [&_[data-slot=gs-card-content]]:w-full [&_[data-slot=gs-card-content]]:items-stretch"
    >
      <div className="flex w-full min-w-0 flex-col gap-space-4">
        {!live ? (
          <p className="text-caption text-text-muted">
            Sign in and open a live subject to edit.
          </p>
        ) : null}

        {error ? (
          <p className="text-body-sm text-status-error" role="alert">
            {error}
          </p>
        ) : null}

        {editing && specMessages.length > 0 ? (
          <div role="alert" className="flex flex-col gap-space-1">
            {specMessages.map((message) => (
              <p key={message} className="text-ui-sm text-status-error">
                {message}
              </p>
            ))}
          </div>
        ) : null}

        <Row label="Course code & name">
          {editing ? (
            <div className="flex w-full min-w-0 flex-col gap-space-2">
              <Input
                size="Compact"
                value={draftCode}
                onChange={(e) => setDraftCode(e.target.value)}
                onBlur={() => markSpecTouched("courseCode")}
                invalid={Boolean(specError("courseCode"))}
                aria-label="Course code"
                placeholder={FIELD_PLACEHOLDERS.subjectCode}
                className="w-full min-w-0"
              />
              <Input
                size="Compact"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                onBlur={() => markSpecTouched("title")}
                invalid={Boolean(specError("title"))}
                aria-label="Course name"
                placeholder={FIELD_PLACEHOLDERS.subjectTitle}
                className="w-full min-w-0"
              />
            </div>
          ) : (
            <SpecValue>
              {dash(code)}
              {title.trim() ? ` — ${title.trim()}` : ""}
            </SpecValue>
          )}
        </Row>

        <Row label="Credit units">
          {editing ? (
            <div className="grid w-full min-w-0 grid-cols-1 gap-space-2 md:grid-cols-2">
              <label className="flex min-w-0 flex-col gap-space-1">
                <span className="text-caption text-text-muted">Lecture</span>
                <Input
                  size="Compact"
                  type="number"
                  min={0}
                  step="0.5"
                  value={draftLectureUnits}
                  onChange={(e) => setDraftLectureUnits(e.target.value)}
                  onBlur={() => markSpecTouched("units")}
                  invalid={Boolean(specError("units"))}
                  aria-label="Lecture units"
                  placeholder={FIELD_PLACEHOLDERS.lectureUnits}
                  className="w-full min-w-0"
                />
              </label>
              <label className="flex min-w-0 flex-col gap-space-1">
                <span className="text-caption text-text-muted">Laboratory</span>
                <Input
                  size="Compact"
                  type="number"
                  min={0}
                  step="0.5"
                  value={draftLabUnits}
                  onChange={(e) => setDraftLabUnits(e.target.value)}
                  onBlur={() => markSpecTouched("units")}
                  invalid={Boolean(specError("units"))}
                  aria-label="Laboratory units"
                  placeholder={FIELD_PLACEHOLDERS.labUnits}
                  className="w-full min-w-0"
                />
              </label>
            </div>
          ) : (
            <SpecValue>{unitsDisplay}</SpecValue>
          )}
        </Row>

        <Row label="Pre-req / Co-req">
          {editing ? (
            <div className="grid w-full min-w-0 grid-cols-1 gap-space-2 md:grid-cols-2">
              <label className="flex min-w-0 flex-col gap-space-1">
                <span className="text-caption text-text-muted">
                  Pre-requisite
                </span>
                <Input
                  size="Compact"
                  value={draftPrereq}
                  onChange={(e) => setDraftPrereq(e.target.value)}
                  onBlur={() => markSpecTouched("prerequisite")}
                  invalid={Boolean(specError("prerequisite"))}
                  aria-label="Pre-requisite"
                  placeholder={FIELD_PLACEHOLDERS.prerequisite}
                  className="w-full min-w-0"
                />
              </label>
              <label className="flex min-w-0 flex-col gap-space-1">
                <span className="text-caption text-text-muted">
                  Co-requisite
                </span>
                <Input
                  size="Compact"
                  value={draftCoreq}
                  onChange={(e) => setDraftCoreq(e.target.value)}
                  aria-label="Co-requisite"
                  placeholder={FIELD_PLACEHOLDERS.corequisite}
                  className="w-full min-w-0"
                />
              </label>
            </div>
          ) : (
            <div className="flex w-full min-w-0 flex-col gap-space-1">
              <SpecValue>
                Pre-req: {dash(prerequisite)}
              </SpecValue>
              <SpecValue>
                Co-req: {dash(spec.corequisite)}
              </SpecValue>
            </div>
          )}
        </Row>

        <Row label="Contact hours">
          {editing ? (
            <div className="grid w-full min-w-0 grid-cols-1 gap-space-2 md:grid-cols-2">
              <label className="flex min-w-0 flex-col gap-space-1">
                <span className="text-caption text-text-muted">Lecture</span>
                <Input
                  size="Compact"
                  type="number"
                  min={0}
                  step="1"
                  value={draftLectureHours}
                  onChange={(e) => setDraftLectureHours(e.target.value)}
                  onBlur={() => markSpecTouched("hours")}
                  invalid={Boolean(specError("hours"))}
                  aria-label="Lecture contact hours"
                  placeholder={FIELD_PLACEHOLDERS.lectureHours}
                  className="w-full min-w-0"
                />
              </label>
              <label className="flex min-w-0 flex-col gap-space-1">
                <span className="text-caption text-text-muted">Laboratory</span>
                <Input
                  size="Compact"
                  type="number"
                  min={0}
                  step="1"
                  value={draftLabHours}
                  onChange={(e) => setDraftLabHours(e.target.value)}
                  onBlur={() => markSpecTouched("hours")}
                  invalid={Boolean(specError("hours"))}
                  aria-label="Laboratory contact hours"
                  placeholder={FIELD_PLACEHOLDERS.labHours}
                  className="w-full min-w-0"
                />
              </label>
            </div>
          ) : (
            <SpecValue>{hoursDisplay}</SpecValue>
          )}
        </Row>

        <Row label="Effectivity">
          {editing ? (
            <Input
              size="Compact"
              value={draftEffectivity}
                  onChange={(e) => setDraftEffectivity(e.target.value)}
                  onBlur={() => markSpecTouched("effectivity")}
                  invalid={Boolean(specError("effectivity"))}
              aria-label="Effectivity"
              placeholder={FIELD_PLACEHOLDERS.effectivity}
              className="w-full min-w-0"
            />
          ) : (
            <SpecValue>{dash(effectivity)}</SpecValue>
          )}
        </Row>

        <Row label="Learning modality">
          {editing ? (
            <Input
              size="Compact"
              value={draftModality}
              onChange={(e) => setDraftModality(e.target.value)}
              aria-label="Learning modality"
              placeholder={FIELD_PLACEHOLDERS.learningModality}
              className="w-full min-w-0"
            />
          ) : (
            <SpecValue>{dash(spec.learningModality)}</SpecValue>
          )}
        </Row>

        <Row label="Learning resources">
          {editing ? (
            <Input
              size="Compact"
              value={draftResources}
              onChange={(e) => setDraftResources(e.target.value)}
              aria-label="Learning resources needed"
              placeholder={FIELD_PLACEHOLDERS.learningResources}
              className="w-full min-w-0"
            />
          ) : (
            <SpecValue>{dash(spec.learningResources)}</SpecValue>
          )}
        </Row>

        <Row label="Outcomes-based evidence">
          {editing ? (
            <Input
              size="Compact"
              value={draftEvidence}
              onChange={(e) => setDraftEvidence(e.target.value)}
              aria-label="Outcomes-based evidence"
              placeholder={FIELD_PLACEHOLDERS.obeEvidence}
              className="w-full min-w-0"
            />
          ) : (
            <SpecValue>{dash(spec.outcomesBasedEvidence)}</SpecValue>
          )}
        </Row>

        <Row label="Course description">
          {editing ? (
            <Textarea
              rows={6}
              value={draftDescription}
              onChange={(e) => setDraftDescription(e.target.value)}
              aria-label="Course description"
              placeholder={FIELD_PLACEHOLDERS.courseDescription}
              className="w-full min-w-0"
            />
          ) : (
            <SpecValue className="whitespace-pre-wrap">
              {dash(spec.courseDescription)}
            </SpecValue>
          )}
        </Row>

        {/* KEEP: Semester is always read-only — not part of patchSubject here. */}
        <Row label="Semester">
          <SpecValue>{dash(semesterLabel)}</SpecValue>
        </Row>
      </div>
    </Card>
  );
}
