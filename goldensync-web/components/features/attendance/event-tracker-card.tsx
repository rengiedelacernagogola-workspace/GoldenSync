"use client";

// WHAT: Event Tracker card for /attendance with an inside header ("Event Tracker" + "+" button)
//       and a floating glass prompt modal to add events (Event ID, Name, Purpose, Online/Offline, Mandatory/No).
// HOW: Displays saved student events in a compact scrollable list and persists via /api/attendance/events.
// SCREEN: 3rd card in the /attendance summary grid.
// RISK: Low — UI + authenticated API calls.

import { CircleAlert, Plus, Trash2 } from "lucide-react";
import * as React from "react";
import { createPortal } from "react-dom";

import { Button, Modal } from "@/components/core";
import {
  deleteAttendanceEvent,
  postAttendanceEvent,
} from "@/lib/api/attendance";
import type { AttendanceEventDto } from "@/lib/services/attendance-events";
import {
  createAttendanceEventSchema,
  type EventModeValue,
} from "@/lib/validation/attendance-events";
import { zodFieldErrors } from "@/lib/validation/form-errors";
import { getSequentialLocks } from "@/lib/validation/sequential-form";

export interface EventTrackerCardProps {
  events: AttendanceEventDto[];
  loading: boolean;
  signedIn: boolean;
  onChanged: () => void;
  onToast: (message: string, variant?: "Success" | "Error") => void;
}

export function EventTrackerCard({
  events,
  loading,
  signedIn,
  onChanged,
  onToast,
}: EventTrackerCardProps) {
  const [open, setOpen] = React.useState(false);
  const [eventId, setEventId] = React.useState("");
  const [name, setName] = React.useState("");
  const [purpose, setPurpose] = React.useState("");
  const [eventDate, setEventDate] = React.useState("");
  const [startTime, setStartTime] = React.useState("");
  const [endTime, setEndTime] = React.useState("");
  const [location, setLocation] = React.useState("");
  const [mode, setMode] = React.useState<EventModeValue>("OFFLINE");
  const [mandatory, setMandatory] = React.useState<boolean>(true);
  const [touched, setTouched] = React.useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  const resetForm = React.useCallback(() => {
    setEventId("");
    setName("");
    setPurpose("");
    setEventDate("");
    setStartTime("");
    setEndTime("");
    setLocation("");
    setMode("OFFLINE");
    setMandatory(true);
    setTouched({});
    setSubmitted(false);
  }, []);

  const validation = createAttendanceEventSchema.safeParse({
    eventId,
    name,
    purpose,
    eventDate,
    startTime,
    endTime,
    location,
    mode,
    mandatory,
  });
  const errors = validation.success ? {} : zodFieldErrors(validation.error);
  const locks = getSequentialLocks([
    { key: "eventId", label: "Event ID", valid: !errors.eventId },
    { key: "name", label: "Name", valid: !errors.name },
    { key: "purpose", label: "Purpose", valid: !errors.purpose },
    { key: "location", label: "Location", valid: !errors.location },
    { key: "eventDate", label: "Date", valid: !errors.eventDate },
    { key: "startTime", label: "Start time", valid: !errors.startTime },
    { key: "endTime", label: "End time", valid: !errors.endTime },
    { key: "options", label: "Format & Mandatory", required: false, valid: true },
  ] as const);
  const fieldError = (key: string) =>
    !locks.disabled[key as keyof typeof locks.disabled] &&
    (submitted || touched[key])
      ? errors[key]
      : undefined;
  const markTouched = (key: string) =>
    setTouched((prev) => (prev[key] ? prev : { ...prev, [key]: true }));

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSubmitted(true);
    if (!validation.success) {
      const order = [
        "eventId",
        "name",
        "purpose",
        "location",
        "eventDate",
        "startTime",
        "endTime",
      ];
      const firstKey = order.find((k) => Boolean(errors[k]));
      if (firstKey) {
        document.getElementById(`evt-${firstKey}`)?.focus();
      }
      return;
    }
    setSaving(true);
    try {
      await postAttendanceEvent(validation.data);
      resetForm();
      setOpen(false);
      onToast("Event added.");
      onChanged();
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : "Could not save event.",
        "Error",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      await deleteAttendanceEvent(id);
      onToast("Event removed.");
      onChanged();
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : "Could not remove event.",
        "Error",
      );
    } finally {
      setDeletingId(null);
    }
  }

  if (loading) {
    return (
      <div
        aria-busy="true"
        className="gs-glass min-h-56 w-full animate-pulse rounded-[24px] p-space-6"
      />
    );
  }

  return (
    <>
      <section
        aria-label="Event Tracker"
        className="gs-glass flex min-h-56 w-full flex-col gap-space-3 rounded-[24px] p-space-4 sm:p-space-5"
      >
        <div className="flex items-center justify-between gap-space-2">
          <h3 className="text-ui font-semibold text-text-primary">
            Event Tracker
          </h3>
          <button
            type="button"
            disabled={!signedIn}
            aria-label="Add event"
            title="Add event"
            onClick={() => {
              resetForm();
              setOpen(true);
            }}
            className="gs-float-btn inline-flex size-8 items-center justify-center rounded-full bg-white/[0.06] text-text-secondary transition-colors hover:border-brand-gold/55 hover:text-brand-gold disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="size-4" aria-hidden />
          </button>
        </div>

        {events.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-space-1 text-center">
            <p className="text-ui text-text-secondary">No events yet</p>
            <p className="text-caption text-text-muted">
              Tap + to track an event.
            </p>
          </div>
        ) : (
          <ul className="flex max-h-48 flex-1 flex-col gap-space-2 overflow-y-auto pr-1">
            {events.map((ev) => (
              <li
                key={ev.id}
                title={`${ev.name} — ${ev.purpose} (${ev.mode === "ONLINE" ? "Online" : "Offline"}, ${ev.mandatory ? "Mandatory" : "Optional"})`}
                className="flex items-center justify-between gap-space-2 rounded-[14px] border border-border-subtle bg-white/[0.03] px-space-3 py-space-2"
              >
                <span className="truncate font-mono text-ui font-medium text-brand-gold">
                  {ev.eventId}
                </span>
                <button
                  type="button"
                  disabled={deletingId === ev.id}
                  aria-label={`Remove ${ev.eventId}`}
                  onClick={() => void handleDelete(ev.id)}
                  className="shrink-0 rounded-lg p-1 text-text-muted transition-colors hover:bg-white/[0.08] hover:text-status-error disabled:opacity-40"
                >
                  <Trash2 className="size-3.5 text-status-error" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {open && typeof document !== "undefined"
        ? createPortal(
            <div
              className="gs-overlay-backdrop fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto p-space-4"
              onClick={(e) => {
                if (e.target === e.currentTarget && !saving) setOpen(false);
              }}
            >
              <Modal
                title="Add Event"
                description="Track a school or class event."
                onClose={() => {
                  if (!saving) setOpen(false);
                }}
                className="max-w-lg"
                footer={
                  <>
                    <Button
                      variant="Secondary"
                      size="md"
                      disabled={saving}
                      onClick={() => setOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      variant="Primary"
                      size="md"
                      type="submit"
                      form="event-tracker-form"
                      disabled={saving}
                    >
                      {saving ? "Saving…" : "Save event"}
                    </Button>
                  </>
                }
              >
                <form
                  id="event-tracker-form"
                  noValidate
                  onSubmit={handleSave}
                  className="flex w-full flex-col gap-3.5"
                >
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-[8.5rem_1fr]">
                    <label className="flex min-w-0 flex-col gap-1.5">
                      <span className="text-caption leading-none font-medium text-text-primary/85">
                        Event ID <span className="text-[#f87171]">*</span>
                      </span>
                      <input
                        id="evt-eventId"
                        type="text"
                        maxLength={64}
                        value={eventId}
                        onChange={(e) => setEventId(e.target.value)}
                        onBlur={() => markTouched("eventId")}
                        aria-invalid={Boolean(fieldError("eventId")) || undefined}
                        aria-describedby={
                          fieldError("eventId") ? "evt-eventId-err" : undefined
                        }
                        placeholder="EVT-001"
                        className={`gs-float-btn h-9 w-full rounded-[12px] bg-white/[0.06] px-3 text-ui text-text-primary placeholder:text-text-muted focus:border-brand-gold/55 focus:outline-none ${
                          fieldError("eventId") ? "!border-[#f87171]" : ""
                        }`}
                      />
                      {fieldError("eventId") ? (
                        <span
                          id="evt-eventId-err"
                          role="alert"
                          className="flex items-center gap-1 text-caption text-[#fca5a5]"
                        >
                          <CircleAlert className="size-3.5 shrink-0 text-[#f87171]" aria-hidden />
                          <span>{fieldError("eventId")}</span>
                        </span>
                      ) : null}
                    </label>

                    <label className="flex min-w-0 flex-col gap-1.5">
                      <span className="text-caption leading-none font-medium text-text-primary/85">
                        Name <span className="text-[#f87171]">*</span>
                      </span>
                      <input
                        id="evt-name"
                        type="text"
                        maxLength={160}
                        disabled={locks.disabled.name}
                        title={locks.reason.name}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        onBlur={() => markTouched("name")}
                        aria-invalid={Boolean(fieldError("name")) || undefined}
                        aria-describedby={
                          fieldError("name") ? "evt-name-err" : undefined
                        }
                        placeholder="Event name"
                        className={`gs-float-btn h-9 w-full rounded-[12px] bg-white/[0.06] px-3 text-ui text-text-primary placeholder:text-text-muted focus:border-brand-gold/55 focus:outline-none disabled:cursor-not-allowed disabled:opacity-45 ${
                          fieldError("name") ? "!border-[#f87171]" : ""
                        }`}
                      />
                      {fieldError("name") ? (
                        <span
                          id="evt-name-err"
                          role="alert"
                          className="flex items-center gap-1 text-caption text-[#fca5a5]"
                        >
                          <CircleAlert className="size-3.5 shrink-0 text-[#f87171]" aria-hidden />
                          <span>{fieldError("name")}</span>
                        </span>
                      ) : null}
                    </label>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="flex min-w-0 flex-col gap-1.5">
                      <span className="text-caption leading-none font-medium text-text-primary/85">
                        Purpose <span className="text-[#f87171]">*</span>
                      </span>
                      <input
                        id="evt-purpose"
                        type="text"
                        maxLength={500}
                        disabled={locks.disabled.purpose}
                        title={locks.reason.purpose}
                        value={purpose}
                        onChange={(e) => setPurpose(e.target.value)}
                        onBlur={() => markTouched("purpose")}
                        aria-invalid={Boolean(fieldError("purpose")) || undefined}
                        aria-describedby={
                          fieldError("purpose") ? "evt-purpose-err" : undefined
                        }
                        placeholder="What is this event for?"
                        className={`gs-float-btn h-9 w-full rounded-[12px] bg-white/[0.06] px-3 text-ui text-text-primary placeholder:text-text-muted focus:border-brand-gold/55 focus:outline-none disabled:cursor-not-allowed disabled:opacity-45 ${
                          fieldError("purpose") ? "!border-[#f87171]" : ""
                        }`}
                      />
                      {fieldError("purpose") ? (
                        <span
                          id="evt-purpose-err"
                          role="alert"
                          className="flex items-center gap-1 text-caption text-[#fca5a5]"
                        >
                          <CircleAlert className="size-3.5 shrink-0 text-[#f87171]" aria-hidden />
                          <span>{fieldError("purpose")}</span>
                        </span>
                      ) : null}
                    </label>

                    <label className="flex min-w-0 flex-col gap-1.5">
                      <span className="text-caption leading-none font-medium text-text-primary/85">
                        Location <span className="text-[#f87171]">*</span>
                      </span>
                      <input
                        id="evt-location"
                        type="text"
                        maxLength={200}
                        disabled={locks.disabled.location}
                        title={locks.reason.location}
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        onBlur={() => markTouched("location")}
                        aria-invalid={Boolean(fieldError("location")) || undefined}
                        aria-describedby={
                          fieldError("location") ? "evt-location-err" : undefined
                        }
                        placeholder="Room, venue, or link"
                        className={`gs-float-btn h-9 w-full rounded-[12px] bg-white/[0.06] px-3 text-ui text-text-primary placeholder:text-text-muted focus:border-brand-gold/55 focus:outline-none disabled:cursor-not-allowed disabled:opacity-45 ${
                          fieldError("location") ? "!border-[#f87171]" : ""
                        }`}
                      />
                      {fieldError("location") ? (
                        <span
                          id="evt-location-err"
                          role="alert"
                          className="flex items-center gap-1 text-caption text-[#fca5a5]"
                        >
                          <CircleAlert className="size-3.5 shrink-0 text-[#f87171]" aria-hidden />
                          <span>{fieldError("location")}</span>
                        </span>
                      ) : null}
                    </label>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <label className="flex min-w-0 flex-col gap-1.5">
                      <span className="text-caption leading-none font-medium text-text-primary/85">
                        Date <span className="text-[#f87171]">*</span>
                      </span>
                      <input
                        id="evt-eventDate"
                        type="date"
                        disabled={locks.disabled.eventDate}
                        title={locks.reason.eventDate}
                        value={eventDate}
                        onChange={(e) => setEventDate(e.target.value)}
                        onBlur={() => markTouched("eventDate")}
                        aria-invalid={
                          Boolean(fieldError("eventDate")) || undefined
                        }
                        aria-describedby={
                          fieldError("eventDate")
                            ? "evt-eventDate-err"
                            : undefined
                        }
                        className={`gs-float-btn h-9 min-w-0 w-full rounded-[12px] bg-white/[0.06] px-3 text-caption font-medium text-text-primary [color-scheme:dark] focus:border-brand-gold/55 focus:outline-none disabled:cursor-not-allowed disabled:opacity-45 ${
                          fieldError("eventDate") ? "!border-[#f87171]" : ""
                        }`}
                      />
                      {fieldError("eventDate") ? (
                        <span
                          id="evt-eventDate-err"
                          role="alert"
                          className="flex items-center gap-1 text-caption text-[#fca5a5]"
                        >
                          <CircleAlert className="size-3.5 shrink-0 text-[#f87171]" aria-hidden />
                          <span>{fieldError("eventDate")}</span>
                        </span>
                      ) : null}
                    </label>

                    <label className="flex min-w-0 flex-col gap-1.5">
                      <span className="text-caption leading-none font-medium text-text-primary/85">
                        Start time <span className="text-[#f87171]">*</span>
                      </span>
                      <input
                        id="evt-startTime"
                        type="time"
                        disabled={locks.disabled.startTime}
                        title={locks.reason.startTime}
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        onBlur={() => markTouched("startTime")}
                        aria-invalid={
                          Boolean(fieldError("startTime")) || undefined
                        }
                        aria-describedby={
                          fieldError("startTime")
                            ? "evt-startTime-err"
                            : undefined
                        }
                        className={`gs-float-btn h-9 min-w-0 w-full rounded-[12px] bg-white/[0.06] px-3 text-caption font-medium text-text-primary [color-scheme:dark] focus:border-brand-gold/55 focus:outline-none disabled:cursor-not-allowed disabled:opacity-45 ${
                          fieldError("startTime") ? "!border-[#f87171]" : ""
                        }`}
                      />
                      {fieldError("startTime") ? (
                        <span
                          id="evt-startTime-err"
                          role="alert"
                          className="flex items-center gap-1 text-caption text-[#fca5a5]"
                        >
                          <CircleAlert className="size-3.5 shrink-0 text-[#f87171]" aria-hidden />
                          <span>{fieldError("startTime")}</span>
                        </span>
                      ) : null}
                    </label>

                    <label className="flex min-w-0 flex-col gap-1.5">
                      <span className="text-caption leading-none font-medium text-text-primary/85">
                        End time <span className="text-[#f87171]">*</span>
                      </span>
                      <input
                        id="evt-endTime"
                        type="time"
                        disabled={locks.disabled.endTime}
                        title={locks.reason.endTime}
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        onBlur={() => markTouched("endTime")}
                        aria-invalid={
                          Boolean(fieldError("endTime")) || undefined
                        }
                        aria-describedby={
                          fieldError("endTime") ? "evt-endTime-err" : undefined
                        }
                        className={`gs-float-btn h-9 min-w-0 w-full rounded-[12px] bg-white/[0.06] px-3 text-caption font-medium text-text-primary [color-scheme:dark] focus:border-brand-gold/55 focus:outline-none disabled:cursor-not-allowed disabled:opacity-45 ${
                          fieldError("endTime") ? "!border-[#f87171]" : ""
                        }`}
                      />
                      {fieldError("endTime") ? (
                        <span
                          id="evt-endTime-err"
                          role="alert"
                          className="flex items-center gap-1 text-caption text-[#fca5a5]"
                        >
                          <CircleAlert className="size-3.5 shrink-0 text-[#f87171]" aria-hidden />
                          <span>{fieldError("endTime")}</span>
                        </span>
                      ) : null}
                    </label>
                  </div>

                  <div className="grid grid-cols-1 gap-3 border-t border-border-subtle pt-3.5 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <span className="text-caption leading-none font-medium text-text-primary/85">
                        Format
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(["ONLINE", "OFFLINE"] as const).map((opt) => {
                          const active = mode === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setMode(opt)}
                              className={`gs-float-btn rounded-[12px] px-2.5 py-1.5 text-caption font-medium transition-colors ${
                                active
                                  ? "!border-brand-gold/55 bg-accent-glass-bg text-brand-gold"
                                  : "bg-white/[0.06] text-text-secondary hover:text-text-primary"
                              }`}
                            >
                              {opt === "ONLINE" ? "Online" : "Offline"}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <span className="text-caption font-medium text-text-secondary">
                        Mandatory
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        {[
                          { label: "Mandatory", value: true },
                          { label: "No", value: false },
                        ].map((opt) => {
                          const active = mandatory === opt.value;
                          return (
                            <button
                              key={opt.label}
                              type="button"
                              onClick={() => setMandatory(opt.value)}
                              className={`gs-float-btn rounded-[12px] px-2.5 py-1.5 text-caption font-medium transition-colors ${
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
                  </div>
                </form>
              </Modal>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
