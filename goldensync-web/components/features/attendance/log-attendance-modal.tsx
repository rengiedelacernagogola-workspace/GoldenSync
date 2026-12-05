"use client";

// WHAT: Floating glass panel for students to log attendance (Present / Absent / Late / Excused).
// HOW: Anchors above the Log button; validates subject + date + status, posts to POST /api/attendance/records.
// SCREEN: Opened by the + icon on the attendance records card footer.
// EDIT: Change default status or optional time inputs below. RISK: Medium — writes to database.

import { CircleAlert, X } from "lucide-react";
import * as React from "react";
import { createPortal } from "react-dom";

import { Button } from "@/components/core";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { postActivity } from "@/lib/api/activity";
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
  /** Button that opens this panel — used to float the panel above it. */
  anchorRef?: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  onSaved: () => void;
  onError: (message: string) => void;
}

type PanelPos = { top: number; left: number; width: number; maxHeight: number };

function placeAboveAnchor(anchor: HTMLElement): PanelPos {
  const rect = anchor.getBoundingClientRect();
  const gap = 10;
  const width = Math.min(360, Math.max(280, window.innerWidth - 24));
  const maxHeight = Math.min(520, window.innerHeight - 24);
  let left = rect.right - width;
  left = Math.max(12, Math.min(left, window.innerWidth - width - 12));
  const spaceAbove = rect.top - gap - 12;
  const spaceBelow = window.innerHeight - rect.bottom - gap - 12;
  const openAbove = spaceAbove >= 220 || spaceAbove >= spaceBelow;
  if (openAbove) {
    const height = Math.min(maxHeight, Math.max(180, spaceAbove));
    return {
      top: Math.max(12, rect.top - gap - height),
      left,
      width,
      maxHeight: height,
    };
  }
  return {
    top: Math.min(rect.bottom + gap, window.innerHeight - 24),
    left,
    width,
    maxHeight: Math.min(maxHeight, Math.max(180, spaceBelow)),
  };
}

export function LogAttendanceModal({
  open,
  subjects,
  anchorRef,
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
  const [pos, setPos] = React.useState<PanelPos | null>(null);
  const panelRef = React.useRef<HTMLDivElement | null>(null);

  const updatePos = React.useCallback(() => {
    const anchor = anchorRef?.current;
    if (!anchor) {
      setPos({
        top: 72,
        left: Math.max(12, (window.innerWidth - 360) / 2),
        width: Math.min(360, window.innerWidth - 24),
        maxHeight: Math.min(520, window.innerHeight - 96),
      });
      return;
    }
    setPos(placeAboveAnchor(anchor));
  }, [anchorRef]);

  React.useLayoutEffect(() => {
    if (!open) {
      setPos(null);
      return;
    }
    setTouched({});
    setSubmitted(false);
    if (subjects.length > 0 && !subjects.some((s) => s.id === subjectId)) {
      setSubjectId(subjects[0].id);
    }
    updatePos();
    const onResize = () => updatePos();
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onResize, true);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onResize, true);
    };
  }, [open, subjects, subjectId, updatePos]);

  React.useEffect(() => {
    if (!open) return;
    function isInsideFloatingUi(node: Node) {
      if (!(node instanceof Element)) return false;
      return Boolean(
        node.closest(
          '[data-slot="select-content"], [data-slot="select-trigger"], [role="listbox"], [data-radix-popper-content-wrapper]',
        ),
      );
    }
    // click (not mousedown) so the Log attendance trigger still receives its tap
    function onDocClick(e: MouseEvent) {
      if (saving) return;
      const target = e.target as Node | null;
      if (!target) return;
      if (panelRef.current?.contains(target)) return;
      if (anchorRef?.current?.contains(target)) return;
      if (isInsideFloatingUi(target)) return;
      onClose();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !saving) onClose();
    }
    document.addEventListener("click", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, saving, onClose, anchorRef]);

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
    {
      key: "timeOut",
      label: "Time out",
      required: false,
      valid: !errors.timeOut,
    },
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
      const subject = subjects.find((s) => s.id === validation.data.subjectId);
      void postActivity({
        kind: "system",
        title: "Attendance logged",
        detail: `${subject?.code ?? "Subject"} · ${validation.data.status.toLowerCase()} · ${validation.data.date}`,
        entity: "Subject",
        entityId: validation.data.subjectId,
      }).catch(() => {});
      setNote("");
      onSaved();
      onClose();
    } catch (err) {
      onError(
        err instanceof Error ? err.message : "Failed to save attendance.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (!open || typeof document === "undefined" || !pos) return null;

  return createPortal(
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="log-att-title"
      className="gs-glass gs-glass-overlay gs-overlay-in fixed z-[200] flex flex-col overflow-hidden rounded-[20px] text-white"
      style={{
        top: pos.top,
        left: pos.left,
        width: pos.width,
        maxHeight: pos.maxHeight,
      }}
    >
      <div className="flex shrink-0 items-start justify-between gap-2 border-b border-white/10 px-3.5 py-3">
        <div className="min-w-0">
          <h2
            id="log-att-title"
            className="text-sm font-semibold leading-tight text-white"
          >
            Log attendance
          </h2>
          <p className="mt-0.5 text-[11px] leading-snug text-white/65">
            Record status for a class session.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (!saving) onClose();
          }}
          className="gs-float-btn inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-white/80 hover:text-white"
          aria-label="Close"
        >
          <X className="size-3.5" aria-hidden />
        </button>
      </div>

      <form
        noValidate
        onSubmit={(e) => void handleSubmit(e)}
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-3.5 py-3">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-1">
              <label
                htmlFor="log-att-subject"
                className="text-[11px] font-medium leading-none text-white/85"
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
                  className={`gs-float-btn h-9 min-h-9 w-full rounded-[12px] bg-white/[0.06] px-3 text-caption font-medium text-white focus-visible:border-brand-gold/55 ${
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
                <SelectContent
                  alignItemWithTrigger={false}
                  className="gs-filter-menu !shadow-none"
                >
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
                  className="flex items-center gap-1 text-[11px] text-[#fca5a5]"
                >
                  <CircleAlert
                    className="size-3.5 shrink-0 text-[#f87171]"
                    aria-hidden
                  />
                  <span>{fieldError("subjectId")}</span>
                </span>
              ) : null}
            </div>

            <div className="flex min-w-0 flex-col gap-1">
              <label
                htmlFor="log-att-date"
                className="text-[11px] font-medium leading-none text-white/85"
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
                className={`gs-float-btn h-9 min-w-0 w-full rounded-[12px] bg-white/[0.06] px-3 text-caption font-medium text-white [color-scheme:dark] outline-none focus:border-brand-gold/55 disabled:cursor-not-allowed disabled:opacity-45 ${
                  fieldError("date") ? "!border-[#f87171]" : ""
                }`}
              />
              {fieldError("date") ? (
                <span
                  id="log-att-date-err"
                  role="alert"
                  className="flex items-center gap-1 text-[11px] text-[#fca5a5]"
                >
                  <CircleAlert
                    className="size-3.5 shrink-0 text-[#f87171]"
                    aria-hidden
                  />
                  <span>{fieldError("date")}</span>
                </span>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="flex min-w-0 flex-col gap-1">
              <label
                htmlFor="log-att-time-in"
                className="text-[11px] font-medium leading-none text-white/85"
              >
                Time in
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
                className={`gs-float-btn h-9 min-w-0 w-full rounded-[12px] bg-white/[0.06] px-3 text-caption font-medium text-white [color-scheme:dark] outline-none focus:border-brand-gold/55 disabled:cursor-not-allowed disabled:opacity-45 ${
                  fieldError("timeIn") ? "!border-[#f87171]" : ""
                }`}
              />
              {fieldError("timeIn") ? (
                <span
                  id="log-att-time-in-err"
                  role="alert"
                  className="flex items-center gap-1 text-[11px] text-[#fca5a5]"
                >
                  <CircleAlert
                    className="size-3.5 shrink-0 text-[#f87171]"
                    aria-hidden
                  />
                  <span>{fieldError("timeIn")}</span>
                </span>
              ) : null}
            </div>
            <div className="flex min-w-0 flex-col gap-1">
              <label
                htmlFor="log-att-time-out"
                className="text-[11px] font-medium leading-none text-white/85"
              >
                Time out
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
                className={`gs-float-btn h-9 min-w-0 w-full rounded-[12px] bg-white/[0.06] px-3 text-caption font-medium text-white [color-scheme:dark] outline-none focus:border-brand-gold/55 disabled:cursor-not-allowed disabled:opacity-45 ${
                  fieldError("timeOut") ? "!border-[#f87171]" : ""
                }`}
              />
              {fieldError("timeOut") ? (
                <span
                  id="log-att-time-out-err"
                  role="alert"
                  className="flex items-center gap-1 text-[11px] text-[#fca5a5]"
                >
                  <CircleAlert
                    className="size-3.5 shrink-0 text-[#f87171]"
                    aria-hidden
                  />
                  <span>{fieldError("timeOut")}</span>
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex flex-col gap-1.5 border-t border-white/10 pt-3">
            <p className="text-[11px] font-medium leading-none text-white/70">
              Status
            </p>
            <div
              role="radiogroup"
              aria-label="Attendance status"
              className="grid grid-cols-4 gap-1.5"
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
                    className={`gs-float-btn h-8 rounded-[10px] px-1 text-[10px] font-semibold transition-colors sm:text-[11px] ${
                      active
                        ? "!border-brand-gold/55 bg-accent-glass-bg text-brand-gold"
                        : "bg-white/[0.06] text-white/70 hover:text-white"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="log-att-note"
              className="text-[11px] font-medium leading-none text-white/85"
            >
              Note (optional)
            </label>
            <input
              id="log-att-note"
              type="text"
              maxLength={240}
              disabled={locks.disabled.note}
              title={locks.reason.note}
              placeholder="Room 301, medical excuse…"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              onBlur={() => markTouched("note")}
              aria-invalid={Boolean(fieldError("note")) || undefined}
              aria-describedby={
                fieldError("note") ? "log-att-note-err" : undefined
              }
              className={`gs-float-btn h-9 w-full rounded-[12px] bg-white/[0.06] px-3 text-ui text-white placeholder:text-white/40 outline-none focus:border-brand-gold/55 disabled:cursor-not-allowed disabled:opacity-45 ${
                fieldError("note") ? "!border-[#f87171]" : ""
              }`}
            />
            {fieldError("note") ? (
              <span
                id="log-att-note-err"
                role="alert"
                className="flex items-center gap-1 text-[11px] text-[#fca5a5]"
              >
                <CircleAlert
                  className="size-3.5 shrink-0 text-[#f87171]"
                  aria-hidden
                />
                <span>{fieldError("note")}</span>
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-white/10 px-3.5 py-2.5">
          <Button
            type="button"
            variant="Secondary"
            size="sm"
            disabled={saving}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="Primary"
            size="sm"
            disabled={saving || subjects.length === 0}
            loading={saving}
          >
            {saving ? "Saving…" : "Save entry"}
          </Button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
