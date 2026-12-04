"use client";

// WHAT: Download subject data as CSV or JSON.
// SCREEN: /subjects/[subjectId]/export · format picker + Download button.
// HOW: Live → downloadSubjectExport API; proto → success toast only.

/**
 * Export — CSV / JSON download (Figma `137:2631`, UI-096).
 * FLOW: Format segmented → GET /api/subjects/:id/export (live) or proto toast.
 */

import { Download } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import * as React from "react";

import {
  AppShell,
  Banner,
  Button,
  Card,
  MobileDrawer,
  PageLoader,
  SegmentedControl,
  ToastHost,
  type SidebarActiveId,
  type ToastItem,
} from "@/components/core";
import {
  AccountContentEmpty,
  isAccountContentBlocked,
} from "@/components/features/subjects/account-content-empty";
import { useAccountContentGate } from "@/hooks/use-account-content-gate";
import { useLiveSubject } from "@/hooks/use-live-subject";
import { downloadSubjectExport } from "@/lib/api/subjects";
import { pathForNav } from "@/lib/nav";

// WHAT: Format picker, info banner, download + toast feedback.
function ExportBody() {
  const params = useParams();
  const router = useRouter();
  const subjectId = String(params.subjectId ?? "ite-14");
  const { gate, subjectSelected } = useAccountContentGate();
  const subject = useLiveSubject(subjectId);
  const blocked = isAccountContentBlocked(gate);

  const [collapsed, setCollapsed] = React.useState(false);
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [format, setFormat] = React.useState("CSV");
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);
  const [saving, setSaving] = React.useState(false);

  function handleNav(id: SidebarActiveId) {
    const path = pathForNav(id, subjectSelected ? subject.id : undefined);
    if (path) router.push(path);
  }

  // WHAT: Short-lived toast stack — auto-dismiss after 4 seconds.
  function pushToast(message: string, variant: ToastItem["variant"] = "Success") {
    const id = `export-${Date.now()}`;
    setToasts((prev) => [...prev, { id, message, variant }]);
    window.setTimeout(
      () => setToasts((prev) => prev.filter((t) => t.id !== id)),
      4000,
    );
  }

  // WHAT: Creates a temporary <a download> from blob URL — no server file path exposed.
  // RISK: User must allow browser downloads; revokeObjectURL avoids memory leak.
  async function handleDownload() {
    const fmt = format.toLowerCase() === "json" ? "json" : "csv";
    if (subject.live) {
      setSaving(true);
      try {
        const { filename, blob } = await downloadSubjectExport(subject.id, fmt);
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
        pushToast(`${subject.code} exported as ${format}.`);
      } catch (err) {
        pushToast(
          err instanceof Error ? err.message : "Export failed.",
          "Error",
        );
      } finally {
        setSaving(false);
      }
      return;
    }
    pushToast(`${subject.code} export queued as ${format} (prototype).`);
  }

  return (
    <>
      <AppShell
        sidebarVariant={collapsed ? "Collapsed" : "Expanded"}
        subjectSelected={subjectSelected}
        activeId="export"
        activeSubjectId={subjectSelected ? subject.id : null}
        subjectCode={subjectSelected ? subject.code : undefined}
        subjectTitle={subjectSelected ? subject.title : undefined}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        onNav={handleNav}
        topBar={{
          title: "Export",
          semesterLabel: subjectSelected ? subject.semesterLabel : "",
          hideAddSubject: true,
          hideSemester: true,
          onMenuClick: () => setDrawerOpen(true),
        }}
      >
        {gate === "loading" || (!blocked && !subject.ready) ? (
          <div className="flex min-h-[55dvh] w-full flex-1 items-center justify-center">
            <PageLoader label="Loading export…" />
          </div>
        ) : blocked ? (
          <AccountContentEmpty kind={gate} />
        ) : (
          <div className="gs-fade-up flex w-full max-w-xl flex-col gap-space-6">
            {/* WHAT: Floating tinted glass context strip for Export page. RISK: Low */}
            <div className="gs-glass rounded-[24px] px-space-4 py-space-3 sm:px-space-6 sm:py-space-4">
              <p className="text-overline uppercase text-text-muted">
                {subject.code} · {subject.semesterLabel}
                {subject.live ? " · Live" : ""}
              </p>
            </div>
            <Card
              title="Export subject data"
              hasHeader
              className="flex flex-col gap-space-5"
            >
              <div className="flex flex-col gap-space-2">
                <p className="text-body-sm font-medium text-text-secondary">
                  Format
                </p>
                <SegmentedControl
                  aria-label="Export format"
                  value={format}
                  options={[
                    { value: "CSV", label: "CSV" },
                    { value: "JSON", label: "JSON" },
                  ]}
                  onValueChange={setFormat}
                />
              </div>
              <Banner
                variant="Info"
                message="Pack includes plan weeks, notes, grading template, checklist, outcomes, and assessments. Grade Calculator scores stay on this device and are not exported."
                hasAction={false}
                className="w-full"
              />
              <Banner
                variant="Info"
                message="Only your own subject is exported. CSV cells starting with = + - @ are neutralized."
                hasAction={false}
                className="w-full"
              />
              <ul className="list-inside list-disc text-caption text-text-muted">
                <li>JSON: subject detail + notes library + export meta</li>
                <li>CSV: plan, notes, grading JSON, checklist, outcomes, assessments</li>
                <li>Empty notes or plan still download a valid file</li>
              </ul>
              <Button
                variant="Primary"
                size="md"
                disabled={saving}
                onClick={() => void handleDownload()}
              >
                <Download className="size-4" aria-hidden />
                {saving ? "Downloading…" : "Download pack"}
              </Button>
            </Card>
          </div>
        )}
      </AppShell>
      <MobileDrawer
        open={drawerOpen}
        subjectSelected={subjectSelected}
        activeId="export"
        activeSubjectId={subjectSelected ? subject.id : null}
        subjectCode={subjectSelected ? subject.code : undefined}
        subjectTitle={subjectSelected ? subject.title : undefined}
        onClose={() => setDrawerOpen(false)}
        onNav={handleNav}
      />
      <ToastHost
        toasts={toasts}
        onDismiss={(id) =>
          setToasts((prev) => prev.filter((t) => t.id !== id))
        }
      />
    </>
  );
}

// WHAT: Route entry for subject export download page.
export default function ExportPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-bg-base text-text-muted">
          Loading…
        </div>
      }
    >
      <ExportBody />
    </React.Suspense>
  );
}
