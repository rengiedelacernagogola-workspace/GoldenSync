"use client";

// WHAT: Modal form for students to log their own attendance (Present / Absent / Late / Excused).
// HOW: Validates subject + date + status, posts to POST /api/attendance/records, then refreshes summary.
// SCREEN: Opened by the "Log Attendance" button on /attendance.
// EDIT: Change default status or optional time inputs below. RISK: Medium — writes to database.

import { CircleAlert } from "lucide-react";
import * as React from "react";
import { createPortal } from "react-dom";

import { Button, Modal } from "@/components/core";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { postAttendanceRecord } from "@/lib/api/attendance";
import { todayIsoDate } from "@/lib/domain/holidays-ph";
import {
  createAttendanceRecordSchema,
  type AttendanceStatusValue,
} from "@/lib/validation/attendance";
import { zodFieldErrors } from "@/lib/validation/form-errors";
import { getSequentialLocks } from "@/lib/validation/sequential-form";

export interface LogAttendanceSubjectOption {
  id: string;
  code: string;
  title: string;
}

export interface LogAttendanceModalProps {
  open: boolean;
  subjects: LogAttendanceSubjectOption[];
  onClose: () => void;
  onSaved: () => void;
  onError: (message: string) => void;
}

export function LogAttendanceModal({
  open,
  subjects,
  onClose,
  onSaved,
  onError,
}: LogAttendanceModalProps) {
  const [subjectId, setSubjectId] = React.useState("");
  const [date, setDate] = React.useState(todayIsoDate);
  const [status, setStatus] = React.useState<AttendanceStatusValue>("PRESENT");
  const [timeIn, setTimeIn] = React.useState("");
  const [timeOut, setTimeOut] = React.useState("");
  const [note, setNote] = React.useState("");
  const [touched, setTouched] = React.useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (open) {
      setTouched({});
      setSubmitted(false);
      if (subjects.length > 0 && !subjects.some((s) => s.id === subjectId)) {
        setSubjectId(subjects[0].id);
      }
    }
  }, [open, subjects, subjectId]);

  const validation = createAttendanceRecordSchema.safeParse({
    subjectId,
    date,
    status,
    timeIn: timeIn.trim() || null,
    timeOut: timeOut.trim() || null,
    note: note.trim() || null,
  });
  const errors = validation.success ? {} : zodFieldErrors(validation.error);
  const locks = getSequentialLocks([
    { key: "subjectId", label: "Subject", valid: !errors.subjectId },
    { key: "date", label: "Date", valid: !errors.date },
    { key: "timeIn", label: "Time in", required: false, valid: !errors.timeIn },
    { key: "timeOut", label: "Time out", required: false, valid: !errors.timeOut },
    { key: "status", label: "Status", valid: true },
    { key: "note", label: "Note", required: false, valid: !errors.note },
  ] as const);
  const fieldError = (key: string) =>
    !locks.disabled[key as keyof typeof locks.disabled] &&
    (submitted || touched[key])
      ? errors[key]
      : undefined;
  const markTouched = (key: string) =>
    setTouched((prev) => (prev[key] ? prev : { ...prev, [key]: true }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSubmitted(true);
    if (!validation.success) {
      const idMap: Record<string, string> = {
        subjectId: "log-att-subject",
        date: "log-att-date",
        timeIn: "log-att-time-in",
        timeOut: "log-att-time-out",
        note: "log-att-note",
      };
      const firstKey = Object.keys(idMap).find((k) => Boolean(errors[k]));
      if (firstKey) {
        document.getElementById(idMap[firstKey])?.focus();
      }
      return;
    }
    setSaving(true);
    try {
      await postAttendanceRecord(validation.data);
      setNote("");
      onSaved();
      onClose();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to save attendance.");
    } finally {
      setSaving(false);
    }
  }

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="gs-overlay-backdrop fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto p-space-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <Modal
        title="Log Attendance"
        description="Record your attendance status for a class session."
        centerHeader
        onClose={onClose}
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
            disabled={saving || subjects.length === 0}
            onClick={(e) => void handleSubmit(e)}
          >
            {saving ? "Saving…" : "Save entry"}
          </Button>
        </>
      }
    >
      <form
        noValidate
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-col gap-3.5"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-1.5">
            <label
              htmlFor="log-att-subject"
              className="text-caption leading-none font-medium text-text-primary/85"
            >
              Subject <span className="text-[#f87171]">*</span>
            </label>
            <Select
              value={subjectId}
              onValueChange={(v) => {
                setSubjectId(v ?? "");
                markTouched("subjectId");
              }}
            >
              <SelectTrigger
                id="log-att-subject"
                aria-invalid={Boolean(fieldError("subjectId")) || undefined}
                aria-describedby={
                  fieldError("subjectId") ? "log-att-subject-err" : undefined
                }
                className={`gs-float-btn h-9 min-h-9 w-full rounded-[12px] bg-white/[0.06] px-3 text-caption font-medium text-text-primary focus-visible:border-brand-gold/55 ${
                  fieldError("subjectId") ? "!border-[#f87171]" : ""
                }`}
              >
                <SelectValue placeholder="Select a subject">
                  {(() => {
                    const picked = subjects.find((s) => s.id === subjectId);
                    return picked ? picked.code : null;
                  })()}
                </SelectValue>
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                {subjects.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.code}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {fieldError("subjectId") ? (
              <span
                id="log-att-subject-err"
                role="alert"
                className="flex items-center gap-1 text-caption text-[#fca5a5]"
              >
                <CircleAlert className="size-3.5 shrink-0 text-[#f87171]" aria-hidden />
                <span>{fieldError("subjectId")}</span>
              </span>
            ) : null}
          </div>

          <div className="flex min-w-0 flex-col gap-1.5">
            <label
              htmlFor="log-att-date"
              className="text-caption leading-none font-medium text-text-primary/85"
            >
              Date <span className="text-[#f87171]">*</span>
            </label>
            <input
              id="log-att-date"
              type="date"
              disabled={locks.disabled.date}
              title={locks.reason.date}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              onBlur={() => markTouched("date")}
              aria-invalid={Boolean(fieldError("date")) || undefined}
              aria-describedby={
                fieldError("date") ? "log-att-date-err" : undefined
              }
              className={`gs-float-btn h-9 min-w-0 w-full rounded-[12px] bg-white/[0.06] px-3 text-caption font-medium text-text-primary [color-scheme:dark] outline-none focus:border-brand-gold/55 disabled:cursor-not-allowed disabled:opacity-45 ${
                fieldError("date") ? "!border-[#f87171]" : ""
              }`}
            />
            {fieldError("date") ? (
              <span
                id="log-att-date-err"
                role="alert"
                className="flex items-center gap-1 text-caption text-[#fca5a5]"
              >
                <CircleAlert className="size-3.5 shrink-0 text-[#f87171]" aria-hidden />
                <span>{fieldError("date")}</span>
              </span>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-1.5">
            <label
              htmlFor="log-att-time-in"
              className="text-caption leading-none font-medium text-text-primary/85"
            >
              Time in (optional)
            </label>
            <input
              id="log-att-time-in"
              type="time"
              disabled={locks.disabled.timeIn}
              title={locks.reason.timeIn}
              value={timeIn}
              onChange={(e) => setTimeIn(e.target.value)}
              onBlur={() => markTouched("timeIn")}
              aria-invalid={Boolean(fieldError("timeIn")) || undefined}
              aria-describedby={
                fieldError("timeIn") ? "log-att-time-in-err" : undefined
              }
              className={`gs-float-btn h-9 min-w-0 w-full rounded-[12px] bg-white/[0.06] px-3 text-caption font-medium text-text-primary [color-scheme:dark] outline-none focus:border-brand-gold/55 disabled:cursor-not-allowed disabled:opacity-45 ${
                fieldError("timeIn") ? "!border-[#f87171]" : ""
              }`}
            />
            {fieldError("timeIn") ? (
              <span
                id="log-att-time-in-err"
                role="alert"
                className="flex items-center gap-1 text-caption text-[#fca5a5]"
              >
                <CircleAlert className="size-3.5 shrink-0 text-[#f87171]" aria-hidden />
                <span>{fieldError("timeIn")}</span>
              </span>
            ) : null}
          </div>
          <div className="flex min-w-0 flex-col gap-1.5">
            <label
              htmlFor="log-att-time-out"
              className="text-caption leading-none font-medium text-text-primary/85"
            >
              Time out (optional)
            </label>
            <input
              id="log-att-time-out"
              type="time"
              disabled={locks.disabled.timeOut}
              title={locks.reason.timeOut}
              value={timeOut}
              onChange={(e) => setTimeOut(e.target.value)}
              onBlur={() => markTouched("timeOut")}
              aria-invalid={Boolean(fieldError("timeOut")) || undefined}
              aria-describedby={
                fieldError("timeOut") ? "log-att-time-out-err" : undefined
              }
              className={`gs-float-btn h-9 min-w-0 w-full rounded-[12px] bg-white/[0.06] px-3 text-caption font-medium text-text-primary [color-scheme:dark] outline-none focus:border-brand-gold/55 disabled:cursor-not-allowed disabled:opacity-45 ${
                fieldError("timeOut") ? "!border-[#f87171]" : ""
              }`}
            />
            {fieldError("timeOut") ? (
              <span
                id="log-att-time-out-err"
                role="alert"
                className="flex items-center gap-1 text-caption text-[#fca5a5]"
              >
                <CircleAlert className="size-3.5 shrink-0 text-[#f87171]" aria-hidden />
                <span>{fieldError("timeOut")}</span>
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-border-subtle pt-3.5">
          <p className="text-caption leading-none font-medium text-text-secondary">
            Status
          </p>
          <div
            role="radiogroup"
            aria-label="Attendance status"
            className="grid grid-cols-4 gap-2"
          >
            {(
              [
                { value: "PRESENT", label: "Present" },
                { value: "ABSENT", label: "Absent" },
                { value: "LATE", label: "Late" },
                { value: "EXCUSED", label: "Excused" },
              ] as const
            ).map((opt) => {
              const active = status === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setStatus(opt.value)}
                  className={`gs-float-btn h-9 rounded-[12px] px-2 text-caption font-medium transition-colors ${
                    active
                      ? "!border-brand-gold/55 bg-accent-glass-bg text-brand-gold"
                      : "bg-white/[0.06] text-text-secondary hover:text-text-primary"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="log-att-note"
            className="text-caption leading-none font-medium text-text-primary/85"
          >
            Note (optional)
          </label>
          <input
            id="log-att-note"
            type="text"
            maxLength={240}
            disabled={locks.disabled.note}
            title={locks.reason.note}
            placeholder="Room 301, medical excuse, etc."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            onBlur={() => markTouched("note")}
            aria-invalid={Boolean(fieldError("note")) || undefined}
            aria-describedby={
              fieldError("note") ? "log-att-note-err" : undefined
            }
            className={`gs-float-btn h-9 w-full rounded-[12px] bg-white/[0.06] px-3 text-ui text-text-primary placeholder:text-text-muted outline-none focus:border-brand-gold/55 disabled:cursor-not-allowed disabled:opacity-45 ${
              fieldError("note") ? "!border-[#f87171]" : ""
            }`}
          />
          {fieldError("note") ? (
            <span
              id="log-att-note-err"
              role="alert"
              className="flex items-center gap-1 text-caption text-[#fca5a5]"
            >
              <CircleAlert className="size-3.5 shrink-0 text-[#f87171]" aria-hidden />
              <span>{fieldError("note")}</span>
            </span>
          ) : null}
        </div>
      </form>
      </Modal>
    </div>,
    document.body,
  );
}
