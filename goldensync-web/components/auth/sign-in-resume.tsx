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
import { Check, Shield } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";

import { BrandLogo } from "@/components/brand/brand-logo";
import { PageLoader } from "@/components/ui/peg-top-loader";
import {
  clearSoftLock,
  isWithinSoftLockGrace,
  readSoftLockAtClient,
  softLockGraceMs,
  softLockNeedsHardLogout,
} from "@/lib/auth/soft-lock";
import { limits } from "@/lib/config/limits";
import { useProtoActions } from "@/state";

// WHAT: Formats remaining soft-lock grace milliseconds as "7 min 48s remaining" or "48s remaining". RISK: Low.
function formatRemaining(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins > 0) {
    return `${mins} min ${secs}s remaining`;
  }
  return `${secs}s remaining`;
}

export function SignInResume({
  children,
  footer = null,
}: {
  children: React.ReactNode;
  /** Legal links — only shown with the sign-in UI, never during loading/redirect. */
  footer?: React.ReactNode;
}) {
  const router = useRouter();
  const { isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();
  const { signOut } = useClerk();
  const { setSessionActive } = useProtoActions();
  const [ready, setReady] = React.useState(false);
  const [showContinue, setShowContinue] = React.useState(false);
  const [signOutError, setSignOutError] = React.useState<string | null>(null);
  const [switchingAccount, setSwitchingAccount] = React.useState(false);
  const [remainingMs, setRemainingMs] = React.useState<number | null>(null);
  const graceMs = softLockGraceMs(limits.SOFT_LOCK_GRACE_MINUTES);

  // WHAT: Live 1-second countdown for the soft-lock grace pill while the Welcome Back card is visible. RISK: Low.
  React.useEffect(() => {
    if (!showContinue) {
      setRemainingMs(null);
      return;
    }
    const updateRemaining = () => {
      const lockedAt = readSoftLockAtClient();
      if (lockedAt == null) {
        setRemainingMs(null);
        return;
      }
      const left = Math.max(0, lockedAt + graceMs - Date.now());
      setRemainingMs(left);
    };
    updateRemaining();
    const id = window.setInterval(updateRemaining, 1000);
    return () => window.clearInterval(id);
  }, [showContinue, graceMs]);

  React.useEffect(() => {
    if (!isLoaded) return;

    const lockedAt = readSoftLockAtClient();

    // WHAT: No soft lock — if already signed in, hand off to dashboard loader; else show SignIn.
    if (lockedAt == null) {
      setShowContinue(false);
      setSignOutError(null);
      setReady(true);
      if (isSignedIn) {
        setSessionActive(true);
        router.replace("/dashboard");
      }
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
  }, [graceMs, isLoaded, isSignedIn, router, setSessionActive, signOut]);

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
    return <PageLoader fullScreen label="Checking session…" />;
  }

  // WHAT: After login / already signed in — hide legal footer; show only the loader until dashboard mounts.
  if (isSignedIn && !showContinue) {
    return <PageLoader fullScreen label="Signing you in…" />;
  }

  const email = user?.primaryEmailAddress?.emailAddress ?? null;
  const displayName =
    user?.firstName?.trim() ||
    user?.username?.trim() ||
    email?.split("@")[0]?.trim() ||
    null;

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
          className="mx-auto flex w-full max-w-[400px] flex-col overflow-hidden rounded-[16px] border border-white/12 bg-[rgba(12,48,14,0.52)] text-center shadow-[0_20px_50px_rgba(0,0,0,0.45)] backdrop-blur-md"
        >
          {/* WHAT: Main upper card body aligned with Clerk's Sign-In card sizing, typography, and accent-primary Continue button. RISK: Low. */}
          <div className="flex flex-col items-center gap-4 px-8 pt-8 pb-7">
            {/* WHAT: Soft luminous GoldenSync logo avatar with subtle golden-emerald glow and verified check badge. RISK: Low. */}
            <div className="relative flex size-20 items-center justify-center">
              <span
                aria-hidden
                className="pointer-events-none absolute -inset-2 rounded-full bg-radial from-brand-gold/25 via-accent-primary/20 to-transparent blur-md"
              />
              <div className="relative flex size-18 items-center justify-center rounded-full border border-accent-primary/35 bg-gradient-to-b from-emerald-500/25 via-emerald-800/35 to-emerald-950/65 p-2 shadow-[0_0_22px_rgba(249,220,7,0.2),0_0_36px_rgba(20,176,20,0.18),inset_0_1px_1px_rgba(255,255,255,0.24)] backdrop-blur-sm">
                <BrandLogo
                  size={48}
                  className="size-12 rounded-full drop-shadow-[0_0_10px_rgba(249,220,7,0.45)]"
                />
                <span
                  aria-hidden
                  className="absolute right-0 bottom-0 flex size-5 items-center justify-center rounded-full border-2 border-[#0c300e] bg-accent-primary text-[#062409] shadow-[0_0_8px_rgba(20,176,20,0.5)]"
                >
                  <Check className="size-3 stroke-[3]" />
                </span>
              </div>
            </div>

            {/* WHAT: Heading, email pill, and grace-window copy. RISK: Low. */}
            <div className="flex w-full flex-col items-center gap-1.5">
              <h2 className="text-[1.125rem] font-bold tracking-tight text-white">
                Welcome back
              </h2>
              {email ? (
                <span className="max-w-full truncate rounded-[8px] border border-white/12 bg-white/6 px-3 py-1 font-mono text-xs text-white/80">
                  {email}
                </span>
              ) : null}
              <p className="mt-1 max-w-[300px] text-[13px] leading-relaxed text-text-muted">
                You signed out{" "}
                <strong className="font-semibold text-white">
                  less than {limits.SOFT_LOCK_GRACE_MINUTES} minutes ago
                </strong>
                . Continue without entering your password.
              </p>
            </div>

            {/* WHAT: Live remaining-time badge for the password-free grace window. RISK: Low. */}
            {remainingMs != null ? (
              <div className="inline-flex items-center gap-2 rounded-full border border-accent-primary/35 bg-accent-primary/10 px-3 py-1 text-xs font-medium text-accent-primary tabular-nums">
                <span
                  aria-hidden
                  className="size-1.5 rounded-full bg-accent-primary"
                />
                <span>{formatRemaining(remainingMs)}</span>
              </div>
            ) : null}

            {/* WHAT: Primary Continue CTA matching Clerk's accent-primary button color, height, and radius. RISK: Low. */}
            <button
              type="button"
              onClick={handleContinue}
              disabled={switchingAccount}
              className="mt-1 flex h-10 w-full items-center justify-center gap-2 rounded-[8px] bg-accent-primary px-4 text-sm font-semibold text-[#062409] shadow-[0_4px_14px_rgba(20,176,20,0.28)] transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-primary disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span>
                {displayName ? `Continue as ${displayName}` : "Continue"}
              </span>
              <span aria-hidden className="text-xs leading-none">
                ▸
              </span>
            </button>
          </div>

          {/* WHAT: Lower tinted footer bands mirroring Clerk's Sign-In card footer structure. RISK: Low. */}
          <div className="border-t border-white/10 bg-white/[0.04]">
            <div className="border-b border-white/8 px-8 py-4 text-[13px] text-text-muted">
              Not your account?{" "}
              <button
                type="button"
                onClick={handleUseAnotherAccount}
                disabled={switchingAccount}
                className="font-medium text-accent-primary transition-colors hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-primary disabled:cursor-not-allowed disabled:opacity-50"
              >
                {switchingAccount ? "Switching…" : "Use another account"}
              </button>
            </div>
            <div className="px-8 py-3.5">
              <p className="inline-flex items-center gap-1.5 text-xs text-white/55">
                <Shield className="size-3.5 shrink-0" aria-hidden />
                <span>Secured session · This device is trusted</span>
              </p>
            </div>
          </div>
        </div>
      ) : null}
      {/* WHAT: Clerk SignIn — used after hard logout (password + email OTP when MFA email is on). */}
      {!showContinue ? children : null}
      {footer}
    </div>
  );
}
