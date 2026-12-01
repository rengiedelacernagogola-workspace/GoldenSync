/**
 * WHAT: Completes Clerk Google (and other OAuth) redirect after provider login.
 * HOW: Client callback clears soft-lock, then AuthenticateWithRedirectCallback → /dashboard.
 * SCREEN: Brief loading while Clerk finishes handshake at /sso-callback.
 * KEEP: Public route (no auth.protect). Soft-lock is cleared here so auth always lands.
 * RISK: High — auth redirect.
 */

import { SsoCallbackClient } from "@/components/auth/sso-callback-client";

export default function SsoCallbackPage() {
  return (
    <div className="bg-ambient flex min-h-dvh w-full items-center justify-center bg-bg-base">
      <p className="text-body-sm text-text-muted">Finishing sign-in…</p>
      <SsoCallbackClient />
    </div>
  );
}
