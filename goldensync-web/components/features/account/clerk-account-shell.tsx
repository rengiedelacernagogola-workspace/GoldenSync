"use client";

/**
 * WHAT: Clerk UserProfile host for /account with custom GoldenSync pages.
 * SCREEN: Profile · Security · Privacy & consent · Your data · Danger zone.
 * HOW: Reorders Clerk account/security; mounts custom UserProfile.Page children.
 * RISK: Medium — appearance element keys depend on Clerk version.
 */

import { UserProfile, useUser } from "@clerk/nextjs";
import {
  AlertTriangle,
  Database,
  Shield,
} from "lucide-react";
import * as React from "react";

import { BirthdayField } from "@/components/features/account/birthday-field";
import { gsClerkAccountAppearance } from "@/components/features/account/clerk-account-appearance";
import { DangerZoneSection } from "@/components/features/account/danger-zone-section";
import { PrivacySection } from "@/components/features/account/privacy-section";
import { YourDataSection } from "@/components/features/account/your-data-section";
import { PageLoader } from "@/components/ui/peg-top-loader";

const navIconClass = "size-4";

function PrivacyIcon() {
  return <Shield className={navIconClass} aria-hidden />;
}
function DataIcon() {
  return <Database className={navIconClass} aria-hidden />;
}
function DangerIcon() {
  return <AlertTriangle className={navIconClass} aria-hidden />;
}

export type ClerkAccountShellProps = {
  onToast?: (message: string, variant?: "Success" | "Error") => void;
  onRestored?: () => void;
  onDeleted?: () => void | Promise<void>;
};

/** True when Clerk hash route is the default Profile/account page. */
function useOnAccountProfilePage() {
  const [onProfile, setOnProfile] = React.useState(true);

  React.useEffect(() => {
    function read() {
      const h = window.location.hash.toLowerCase();
      // Empty / account / user hash → Profile. Custom urls: privacy|your-data|danger; security has its own segment.
      const onCustom =
        h.includes("/privacy") ||
        h.includes("/your-data") ||
        h.includes("/danger") ||
        h.includes("/security");
      setOnProfile(!onCustom);
    }
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  return onProfile;
}

/** Full Account settings chrome — glass UserProfile + GoldenSync pages. */
export function ClerkAccountShell({
  onToast,
  onRestored,
  onDeleted,
}: ClerkAccountShellProps) {
  const { isLoaded, isSignedIn, user } = useUser();
  const onProfile = useOnAccountProfilePage();

  if (!isLoaded) {
    return <PageLoader label="Loading account…" className="min-h-[12rem]" />;
  }

  if (!isSignedIn || !user) {
    return (
      <p className="text-body-sm text-text-muted">
        Sign in to manage profile, privacy, exports, and account deletion.
      </p>
    );
  }

  return (
    <div
      data-slot="gs-clerk-account-shell"
      className="flex w-full min-w-0 flex-col gap-space-4"
    >
      {/* WHAT: Birthday above Clerk chrome only on Profile (account page has no child slot). */}
      {onProfile ? <BirthdayField /> : null}

      <UserProfile routing="hash" appearance={gsClerkAccountAppearance}>
        <UserProfile.Page label="account" />
        <UserProfile.Page label="security" />
        <UserProfile.Page
          label="Privacy & consent"
          url="privacy"
          labelIcon={<PrivacyIcon />}
        >
          <PrivacySection />
        </UserProfile.Page>
        <UserProfile.Page
          label="Your data"
          url="your-data"
          labelIcon={<DataIcon />}
        >
          <YourDataSection
            signedIn
            onToast={onToast}
            onRestored={onRestored}
          />
        </UserProfile.Page>
        <UserProfile.Page
          label="Danger zone"
          url="danger"
          labelIcon={<DangerIcon />}
        >
          <DangerZoneSection
            accountEmail={user.primaryEmailAddress?.emailAddress ?? null}
            onDeleted={onDeleted}
          />
        </UserProfile.Page>
      </UserProfile>
    </div>
  );
}
