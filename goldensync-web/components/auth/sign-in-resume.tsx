"use client";

/**
 * WHAT: Sign-in page soft-lock resume — Continue without password within 10 minutes.
 * HOW: Within grace + Clerk still signed in → clear cookie and go to dashboard; past grace or “Use another account” → hard signOut then show SignIn.
 * SCREEN: Optional “Continue as signed-in user” card above the Clerk form.
 * EDIT: Grace from limits.SOFT_LOCK_GRACE_MINUTES; copy strings below.
 * KEEP: After hard logout, Clerk SignIn must require password + email OTP (Dashboard MFA).
 * RISK: High — auth.
 */

import { useAuth, useClerk, useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import * as React from "react";

import { Button } from "@/components/core/button";
import {
  clearSoftLock,
  isWithinSoftLockGrace,
  readSoftLockAtClient,
  softLockGraceMs,
  softLockNeedsHardLogout,
} from "@/lib/auth/soft-lock";
import { limits } from "@/lib/config/limits";
import { useProtoActions } from "@/state";

export function SignInResume({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();
  const { signOut } = useClerk();
  const { setSessionActive } = useProtoActions();
  const [ready, setReady] = React.useState(false);
  const [showContinue, setShowContinue] = React.useState(false);
  const [signOutError, setSignOutError] = React.useState<string | null>(null);
  const [switchingAccount, setSwitchingAccount] = React.useState(false);
  const graceMs = softLockGraceMs(limits.SOFT_LOCK_GRACE_MINUTES);

  React.useEffect(() => {
    if (!isLoaded) return;

    const lockedAt = readSoftLockAtClient();

    // WHAT: No soft lock — show normal SignIn (or leave alone if already signed in elsewhere).
    if (lockedAt == null) {
      setShowContinue(false);
      setSignOutError(null);
      setReady(true);
      return;
    }

    // WHAT: Grace expired — end Clerk session so password + email OTP are required.
    if (softLockNeedsHardLogout(lockedAt, Date.now(), graceMs)) {
      if (isSignedIn) {
        setSignOutError(null);
        void signOut({ redirectUrl: "/sign-in" })
          .then(() => {
            clearSoftLock();
            setShowContinue(false);
          })
          .catch(() => {
            setSignOutError(
              "Could not end the previous session. Check your connection and try again.",
            );
          })
          .finally(() => {
            setReady(true);
          });
        return;
      }
      clearSoftLock();
      setShowContinue(false);
      setReady(true);
      return;
    }

    // WHAT: Still inside grace and session alive — offer password-free Continue.
    if (isWithinSoftLockGrace(lockedAt, Date.now(), graceMs) && isSignedIn) {
      setShowContinue(true);
      setSignOutError(null);
      setReady(true);
      return;
    }

    setShowContinue(false);
    setReady(true);
  }, [graceMs, isLoaded, isSignedIn, signOut]);

  function handleContinue() {
    const lockedAt = readSoftLockAtClient();
    if (
      lockedAt == null ||
      !isWithinSoftLockGrace(lockedAt, Date.now(), graceMs)
    ) {
      setShowContinue(false);
      return;
    }
    clearSoftLock();
    setSessionActive(true);
    setShowContinue(false);
    router.replace("/dashboard");
  }

  // WHAT: Shared-device path — end current Clerk session so another account can sign in.
  function handleUseAnotherAccount() {
    if (switchingAccount) return;
    setSwitchingAccount(true);
    setSignOutError(null);
    void signOut({ redirectUrl: "/sign-in" })
      .then(() => {
        clearSoftLock();
        setShowContinue(false);
      })
      .catch(() => {
        setSignOutError(
          "Could not end the previous session. Check your connection and try again.",
        );
      })
      .finally(() => {
        setSwitchingAccount(false);
      });
  }

  if (!ready) {
    return (
      <p className="text-body-sm text-text-muted">Checking session…</p>
    );
  }

  return (
    <div className="flex w-full max-w-md flex-col gap-space-4">
      {signOutError ? (
        <p className="text-ui text-status-error" role="alert">
          {signOutError}
        </p>
      ) : null}
      {showContinue ? (
        <div
          data-slot="gs-soft-lock-resume"
          className="flex w-full flex-col gap-space-4 rounded-lg border border-border-strong bg-bg-muted p-space-5 shadow-hover sm:p-space-6"
        >
          <div className="flex flex-col gap-space-2 text-left">
            <p className="text-heading-sm text-text-primary">Welcome back</p>
            <p className="text-body-sm text-text-secondary">
              You signed out less than {limits.SOFT_LOCK_GRACE_MINUTES} minutes
              ago
              {user?.primaryEmailAddress?.emailAddress
                ? ` (${user.primaryEmailAddress.emailAddress})`
                : ""}
              . Continue without entering your password.
            </p>
          </div>
          <div className="flex flex-col gap-space-2">
            <Button
              variant="Primary"
              size="md"
              className="w-full"
              onClick={handleContinue}
              disabled={switchingAccount}
            >
              Continue
            </Button>
            <Button
              variant="Ghost"
              size="md"
              className="w-full"
              onClick={handleUseAnotherAccount}
              disabled={switchingAccount}
            >
              {switchingAccount ? "Switching…" : "Use another account"}
            </Button>
          </div>
        </div>
      ) : null}
      {/* WHAT: Clerk SignIn — used after hard logout (password + email OTP when MFA email is on). */}
      {!showContinue ? children : null}
    </div>
  );
}
