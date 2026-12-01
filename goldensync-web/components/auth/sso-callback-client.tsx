"use client";

/**
 * WHAT: Completes Clerk OAuth redirect and clears soft-lock so /dashboard is reachable.
 * HOW: clearSoftLock on mount; AuthenticateWithRedirectCallback finishes the handshake.
 * SCREEN: /sso-callback only.
 * KEEP: Must stay public (no auth.protect). Soft-lock is cleared — not enforced — here.
 * RISK: High — auth redirect.
 */

import { AuthenticateWithRedirectCallback } from "@clerk/nextjs";
import * as React from "react";

import { clearSoftLock } from "@/lib/auth/soft-lock";

export function SsoCallbackClient() {
  React.useEffect(() => {
    /* Google (and other OAuth) counts as a fresh unlock — same as Continue on /sign-in. */
    clearSoftLock();
  }, []);

  return (
    <AuthenticateWithRedirectCallback
      signInForceRedirectUrl="/dashboard"
      signUpForceRedirectUrl="/dashboard"
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      continueSignUpUrl="/sign-up"
    />
  );
}
