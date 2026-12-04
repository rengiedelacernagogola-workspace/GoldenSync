"use client";

// WHAT: Dedicated /attendance page reached from the sidebar Attendance link.
// HOW: Wraps AttendanceDashboard inside AppShell + MobileDrawer with toast notifications.
// SCREEN: Route /attendance — Upcoming Holidays, Last Absent, Last Subject Attended, Total Absences.
// RISK: Low — standard AppShell page wrapper.

import { useRouter } from "next/navigation";
import * as React from "react";

import {
  AppShell,
  MobileDrawer,
  ToastHost,
  type SidebarActiveId,
  type ToastItem,
} from "@/components/core";
import { AttendanceDashboard } from "@/components/features/attendance/attendance-dashboard";
import { PageLoader } from "@/components/ui/peg-top-loader";
import { goldenSyncSeed } from "@/data/seed";
import { getActiveSemester, useLiveData } from "@/hooks/use-live-data";
import { performSoftLogout } from "@/lib/auth/soft-lock";
import { pathForNav } from "@/lib/nav";
import { useProtoActions } from "@/state";

function AttendanceBody() {
  const router = useRouter();
  const live = useLiveData();
  const { setSessionActive } = useProtoActions();
  const [collapsed, setCollapsed] = React.useState(false);
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);

  const liveActive = live.subjects[0];
  const seedActive = goldenSyncSeed.subjects.find((s) => s.isActive);
  const active = liveActive
    ? { id: liveActive.id, code: liveActive.courseCode, title: liveActive.title }
    : seedActive;

  const subjectOptions = React.useMemo(
    () =>
      live.subjects.map((s) => ({
        id: s.id,
        code: s.courseCode,
        title: s.title,
      })),
    [live.subjects],
  );

  function handleNav(id: SidebarActiveId) {
    if (id === "logout") {
      setSessionActive(false);
      performSoftLogout((url) => router.push(url));
      return;
    }
    const path = pathForNav(id, active?.id);
    if (path) router.push(path);
  }

  function pushToast(
    message: string,
    variant: ToastItem["variant"] = "Success",
  ) {
    const id = `att-${Date.now()}`;
    setToasts((prev) => [...prev, { id, message, variant }]);
    window.setTimeout(
      () => setToasts((prev) => prev.filter((t) => t.id !== id)),
      4000,
    );
  }

  return (
    <>
      <AppShell
        sidebarVariant={collapsed ? "Collapsed" : "Expanded"}
        subjectSelected={Boolean(active)}
        activeId="attendance"
        activeSubjectId={active?.id ?? null}
        subjectCode={active?.code}
        subjectTitle={active?.title}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        onNav={handleNav}
        topBar={{
          title: "Attendance",
          hideAddSubject: true,
          hideSemester: true,
          onMenuClick: () => setDrawerOpen(true),
        }}
      >
        <AttendanceDashboard
          signedIn={live.signedIn}
          subjects={subjectOptions}
          semesterLabel={getActiveSemester(live)?.label ?? null}
          yearLevel={getActiveSemester(live)?.yearLevel ?? null}
          onToast={pushToast}
        />
      </AppShell>

      <MobileDrawer
        open={drawerOpen}
        subjectSelected={Boolean(active)}
        activeId="attendance"
        activeSubjectId={active?.id ?? null}
        subjectCode={active?.code}
        subjectTitle={active?.title}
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

export default function AttendancePage() {
  return (
    <React.Suspense
      fallback={<PageLoader fullScreen label="Loading attendance…" />}
    >
      <AttendanceBody />
    </React.Suspense>
  );
}
