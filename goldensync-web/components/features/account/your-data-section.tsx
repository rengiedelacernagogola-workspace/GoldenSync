"use client";

/**
 * WHAT: Your data page — recently deleted, account export, subject export.
 * SCREEN: /account → UserProfile custom page "Your data".
 * HOW: Reuses archived list + downloadAccountExport + downloadSubjectExport.
 * KEEP: Soft-delete restore window = limits.ARCHIVE_RESTORE_DAYS (30).
 * RISK: Medium — exports require sign-in; restore can fail on caps.
 */

import { Download } from "lucide-react";
import * as React from "react";

import { ArchivedSubjectsSection } from "@/components/features/account/archived-subjects-card";
import { Banner, Button, SegmentedControl } from "@/components/core";
import { goldenSyncSeed } from "@/data/seed";
import { useLiveData } from "@/hooks/use-live-data";
import { downloadAccountExport } from "@/lib/api/account";
import { downloadSubjectExport } from "@/lib/api/subjects";
import { limits } from "@/lib/config/limits";

export type YourDataSectionProps = {
  signedIn: boolean;
  onToast?: (message: string, variant?: "Success" | "Error") => void;
  onRestored?: () => void;
};

export function YourDataSection({
  signedIn,
  onToast,
  onRestored,
}: YourDataSectionProps) {
  const live = useLiveData();
  const [exporting, setExporting] = React.useState(false);
  const [selectedExportSubjectId, setSelectedExportSubjectId] =
    React.useState("");
  const [subjectExportFormat, setSubjectExportFormat] = React.useState("CSV");
  const [exportingSubject, setExportingSubject] = React.useState(false);

  const exportableSubjects = React.useMemo(
    () =>
      live.signedIn
        ? live.subjects.map((s) => ({
            id: s.id,
            code: s.courseCode,
            title: s.title,
            live: true,
          }))
        : goldenSyncSeed.subjects.map((s) => ({
            id: s.id,
            code: s.code,
            title: s.title,
            live: false,
          })),
    [live.signedIn, live.subjects],
  );

  React.useEffect(() => {
    if (
      exportableSubjects.length > 0 &&
      !exportableSubjects.some((s) => s.id === selectedExportSubjectId)
    ) {
      setSelectedExportSubjectId(exportableSubjects[0].id);
    }
  }, [exportableSubjects, selectedExportSubjectId]);

  function push(message: string, variant: "Success" | "Error" = "Success") {
    onToast?.(message, variant);
  }

  async function handleExport() {
    if (!signedIn) {
      push("Sign in to export your data.", "Error");
      return;
    }
    setExporting(true);
    try {
      const { filename, blob } = await downloadAccountExport();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      push("Export downloaded.");
    } catch (err) {
      push(err instanceof Error ? err.message : "Export failed.", "Error");
    } finally {
      setExporting(false);
    }
  }

  async function handleSubjectExport() {
    const picked = exportableSubjects.find(
      (s) => s.id === selectedExportSubjectId,
    );
    if (!picked) {
      push("Pick a subject to export.", "Error");
      return;
    }
    const fmt = subjectExportFormat.toLowerCase() === "json" ? "json" : "csv";
    if (!picked.live) {
      push(
        `${picked.code} export queued as ${subjectExportFormat} (prototype).`,
      );
      return;
    }
    setExportingSubject(true);
    try {
      const { filename, blob } = await downloadSubjectExport(picked.id, fmt);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      push(`${picked.code} exported as ${subjectExportFormat}.`);
    } catch (err) {
      push(
        err instanceof Error ? err.message : "Subject export failed.",
        "Error",
      );
    } finally {
      setExportingSubject(false);
    }
  }

  return (
    <div
      data-slot="gs-account-your-data"
      className="flex w-full flex-col gap-space-6"
    >
      <div className="flex w-full flex-col gap-space-1">
        <h1 className="text-heading-md text-text-primary">Your data</h1>
        <p className="text-body-sm text-text-muted">
          Review soft-deleted items and export study data.
        </p>
      </div>

      <ArchivedSubjectsSection
        enabled={signedIn}
        onRestored={onRestored}
      />

      <section className="flex w-full flex-col gap-space-3 border-t border-border-subtle pt-space-4">
        <div className="flex w-full flex-col gap-space-1">
          <h2 className="text-ui font-medium text-text-primary">
            Export account data
          </h2>
          <p className="text-body-sm text-text-muted">Study data as JSON</p>
        </div>
        <Button
          variant="Secondary"
          size="md"
          className="w-full sm:w-fit"
          disabled={exporting}
          onClick={() => void handleExport()}
        >
          <Download className="size-4" aria-hidden />
          {exporting ? "Exporting…" : "Export"}
        </Button>
      </section>

      <section className="flex w-full flex-col gap-space-4 border-t border-border-subtle pt-space-4">
        <div className="flex w-full flex-col gap-space-1">
          <h2 className="text-ui font-medium text-text-primary">
            Export a subject
          </h2>
          <p className="text-body-sm text-text-muted">
            Learning plan, notes, grading template, checklist, outcomes, and
            assessments.
          </p>
        </div>

        {exportableSubjects.length === 0 ? (
          <p className="text-body-sm text-text-muted">
            No subjects available to export yet. Add a subject from the
            Dashboard first.
          </p>
        ) : (
          <div className="flex w-full max-w-xl flex-col gap-space-4">
            <div className="flex flex-col gap-space-2">
              <label
                htmlFor="account-export-subject"
                className="text-body-sm font-medium text-text-secondary"
              >
                Subject
              </label>
              <select
                id="account-export-subject"
                value={selectedExportSubjectId}
                onChange={(e) => setSelectedExportSubjectId(e.target.value)}
                className="min-h-12 w-full rounded-md border border-border-default bg-[var(--glass-input-bg)] px-space-3 text-base text-text-primary outline-none focus:border-accent-primary sm:min-h-11 sm:text-ui"
              >
                {exportableSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-space-2">
              <p className="text-body-sm font-medium text-text-secondary">
                Format
              </p>
              <SegmentedControl
                aria-label="Subject export format"
                value={subjectExportFormat}
                options={[
                  { value: "CSV", label: "CSV" },
                  { value: "JSON", label: "JSON" },
                ]}
                onValueChange={setSubjectExportFormat}
              />
            </div>

            <Banner
              variant="Info"
              message="Only your own subject is exported. Grade Calculator scores stay on this device, and CSV cells starting with = + - @ are neutralized."
              hasAction={false}
              className="w-full"
            />

            <Button
              variant="Primary"
              size="md"
              className="w-full sm:w-fit"
              disabled={exportingSubject || !selectedExportSubjectId}
              onClick={() => void handleSubjectExport()}
            >
              <Download className="size-4" aria-hidden />
              {exportingSubject ? "Downloading…" : "Download"}
            </Button>
          </div>
        )}
      </section>

      <p className="text-caption text-text-muted">
        Soft-deleted subjects can be restored for {limits.ARCHIVE_RESTORE_DAYS}{" "}
        days, then are permanently removed. Account deletion is immediate and
        cannot be undone.
      </p>
    </div>
  );
}
