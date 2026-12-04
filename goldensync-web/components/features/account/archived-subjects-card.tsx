"use client";

// WHAT: Account section listing soft-deleted subjects with Restore.
// SCREEN: Account → Recently deleted (days left before purge).
// HOW: fetchArchivedSubjects + restoreSubject; parent can refresh live data.
// KEEP: Only subjects still inside ARCHIVE_RESTORE_DAYS are restorable via API.
// RISK: Medium — restore can fail on duplicate course code or semester cap.

/**
 * ArchivedSubjectsSection — restore soft-deleted subjects.
 * FLOW: load list → Restore → refresh live subjects / re-fetch list.
 */

import * as React from "react";

import { Button } from "@/components/core/button";
import { toast } from "@/components/ui/toast";
import { limits } from "@/lib/config/limits";
import {
  fetchArchivedSubjects,
  type ArchivedSubjectDto,
} from "@/lib/api/account";
import { ApiClientError } from "@/lib/api/client";
import { restoreSubject } from "@/lib/api/subjects";

function formatArchivedAt(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function daysLeft(iso: string | null): number | null {
  if (!iso) return null;
  const archivedAt = new Date(iso).getTime();
  if (Number.isNaN(archivedAt)) return null;
  const expires =
    archivedAt + limits.ARCHIVE_RESTORE_DAYS * 24 * 60 * 60 * 1000;
  return Math.max(0, Math.ceil((expires - Date.now()) / (24 * 60 * 60 * 1000)));
}

export type ArchivedSubjectsSectionProps = {
  enabled?: boolean;
  onRestored?: () => void;
};

export function ArchivedSubjectsSection({
  enabled = true,
  onRestored,
}: ArchivedSubjectsSectionProps) {
  const [items, setItems] = React.useState<ArchivedSubjectDto[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const reload = React.useCallback(async () => {
    if (!enabled) {
      setItems([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const rows = await fetchArchivedSubjects();
      setItems(rows);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Could not load deleted subjects.",
      );
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  React.useEffect(() => {
    void reload();
  }, [reload]);

  async function handleRestore(row: ArchivedSubjectDto) {
    if (busyId) return;
    setBusyId(row.id);
    setError(null);
    try {
      await restoreSubject(row.id);
      setItems((prev) => prev.filter((r) => r.id !== row.id));
      /* WHAT: Confirm restored subject with a floating glass toast. RISK: Low */
      toast.add({
        title: "Subject restored",
        description: row.courseCode,
        type: "success",
      });
      onRestored?.();
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : "Could not restore subject.";
      setError(msg);
      toast.add({
        title: "Restore failed",
        description: msg,
        type: "error",
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section
      data-slot="gs-archived-subjects"
      className="flex w-full flex-col gap-space-3"
      aria-label="Recently deleted subjects"
    >
      <div className="flex w-full flex-col gap-space-1">
        <h3 className="text-heading-md text-text-primary">Recently deleted</h3>
        <p className="text-body-sm text-text-muted">
          Soft-deleted subjects can be restored for{" "}
          {limits.ARCHIVE_RESTORE_DAYS} days, then they are permanently removed.
        </p>
      </div>

      {error ? (
        <p className="text-body-sm text-status-error" role="alert">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="text-body-sm text-text-muted">Loading…</p>
      ) : items.length === 0 ? (
        <p className="text-body-sm text-text-muted">No deleted subjects.</p>
      ) : (
        <ul className="flex w-full flex-col gap-space-2">
          {items.map((row) => {
            const left = daysLeft(row.archivedAt);
            return (
              <li
                key={row.id}
                className="gs-glass-inner flex w-full flex-col gap-space-2 rounded-[14px] px-space-3 py-space-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex flex-col gap-space-1">
                  <p className="truncate text-ui font-medium text-text-primary">
                    {row.courseCode} · {row.title}
                  </p>
                  <p className="text-ui text-text-muted">
                    {row.semesterLabel} · Deleted{" "}
                    {formatArchivedAt(row.archivedAt)}
                    {left != null ? ` · ${left}d left` : ""}
                  </p>
                </div>
                <Button
                  variant="Secondary"
                  size="sm"
                  className="w-full shrink-0 sm:w-auto"
                  disabled={busyId === row.id || (left != null && left <= 0)}
                  onClick={() => void handleRestore(row)}
                >
                  {busyId === row.id ? "Restoring…" : "Restore"}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** @deprecated Prefer ArchivedSubjectsSection — kept for import compatibility. */
export const ArchivedSubjectsCard = ArchivedSubjectsSection;
