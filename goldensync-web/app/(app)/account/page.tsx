"use client";

/**
 * WHAT: Account settings — Clerk UserProfile shell + GoldenSync custom pages.
 * SCREEN: Route /account from project sidebar.
 * FLOW: Sidebar Account → Profile · Security · Privacy · Your data · Danger zone.
 * RISK: Medium — delete/withdraw wired through child pages.
 */

import { useClerk, useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import * as React from "react";

import {
  AppShell,
  MobileBottomDock,
  ToastHost,
  type SidebarActiveId,
  type ToastItem,
} from "@/components/core";
import { SyncStatusIndicator } from "@/components/core/sync-status-indicator";
import { AccountInstallApp } from "@/components/features/account/account-install-app";
import { ClerkAccountShell } from "@/components/features/account/clerk-account-shell";
import { goldenSyncSeed } from "@/data/seed";
import { useLiveData } from "@/hooks/use-live-data";
import { clearSoftLock, performSoftLogout } from "@/lib/auth/soft-lock";
import { cn } from "@/lib/utils";
import { pathForNav } from "@/lib/nav";
import { useProtoActions } from "@/state";

function displayFullName(input: {
  fullName: string | null | undefined;
  firstName: string | null | undefined;
  lastName: string | null | undefined;
  username: string | null | undefined;
  primaryEmail: string | null | undefined;
}): string {
  const full = (input.fullName ?? "").trim();
  if (full) return full;
  const parts = [input.firstName, input.lastName]
    .map((p) => (p ?? "").trim())
    .filter(Boolean);
  if (parts.length > 0) return parts.join(" ");
  const username = (input.username ?? "").trim();
  if (username) return username;
  const email = (input.primaryEmail ?? "").trim();
  if (email) return email;
  return "Not signed in";
}

export default function AccountPage() {
  const router = useRouter();
  const live = useLiveData();
  const { setSessionActive } = useProtoActions();
  const { isSignedIn, user } = useUser();
  const { signOut } = useClerk();
  const [collapsed, setCollapsed] = React.useState(false);
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);
  const liveActive = live.subjects[0];
  const seedActive = goldenSyncSeed.subjects.find((s) => s.isActive);
  const active = liveActive
    ? { id: liveActive.id, code: liveActive.courseCode, title: liveActive.title }
    : seedActive;

  const overlineName = isSignedIn
    ? displayFullName({
        fullName: user?.fullName,
        firstName: user?.firstName,
        lastName: user?.lastName,
        username: user?.username,
        primaryEmail: user?.primaryEmailAddress?.emailAddress,
      })
    : "Not signed in";

  async function handleNav(id: SidebarActiveId) {
    if (id === "logout") {
      setSessionActive(false);
      performSoftLogout((url) => router.push(url));
      return;
    }
    const path = pathForNav(id, active?.id);
    if (path) router.push(path);
  }

  function pushToast(message: string, variant: ToastItem["variant"] = "Success") {
    const id = `toast-${Date.now()}`;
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
        subjectSelected
        activeId="account"
        activeSubjectId={active?.id}
        subjectCode={active?.code}
        subjectTitle={active?.title}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        onNav={handleNav}
        topBar={{
          title: "Settings",
          hideAddSubject: true,
          hideSemester: true,
        }}
      >
        <div className="gs-fade-up flex w-full min-w-0 flex-1 flex-col gap-space-4">
          <p className="text-overline uppercase text-text-muted">
            {overlineName}
          </p>

          <div
            data-slot="gs-account-settings"
            className={cn(
              "glass-md flex w-full min-w-0 flex-1 flex-col gap-space-0 overflow-x-auto rounded-lg",
              "min-h-[min(100%,calc(100dvh-10rem))]",
            )}
          >
            <header className="flex w-full flex-col gap-space-1 border-b border-border-subtle px-space-3 py-space-3 sm:px-space-6 sm:py-space-5">
              {/* WHAT: One compact row — Settings + sync + Install. RISK: Low */}
              <div className="flex min-w-0 items-center gap-space-2 sm:gap-space-3">
                <h2 className="min-w-0 shrink truncate text-heading-md text-text-primary sm:text-heading-lg">
                  Settings
                </h2>
                <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-space-2">
                  <SyncStatusIndicator showLabel />
                  <AccountInstallApp />
                </div>
              </div>
              <p className="hidden text-body-sm text-text-muted sm:block">
                Manage your account info.
              </p>
            </header>

            <div className="flex w-full min-w-0 flex-1 flex-col gap-space-5 px-space-4 py-space-5 sm:px-space-6 sm:py-space-6">
              <ClerkAccountShell
                onToast={(message, variant) =>
                  pushToast(message, variant === "Error" ? "Error" : "Success")
                }
                onRestored={() => live.refresh()}
                onDeleted={async () => {
                  setSessionActive(false);
                  clearSoftLock();
                  if (isSignedIn) {
                    await signOut({ redirectUrl: "/sign-in" });
                    return;
                  }
                  router.push("/sign-in");
                }}
              />
            </div>
          </div>
        </div>
      </AppShell>
      <MobileBottomDock
        subjectSelected
        activeId="account"
        activeSubjectId={active?.id}
        subjectCode={active?.code}
        subjectTitle={active?.title}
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
