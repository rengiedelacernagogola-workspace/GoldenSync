// WHAT: GoldenSync branded sign-in page (Clerk auth under the card).
// SCREEN: Logo title, email+password+forgot, green+gold card. RISK: High — authentication.
import { Suspense } from "react";

import { SignInCard } from "@/components/auth/sign-in-card";
import { SignInResume } from "@/components/auth/sign-in-resume";
import { LegalFooterLinks } from "@/components/legal/legal-footer-links";

/**
 * Clerk Sign In — centered branded card (resume or email/password form).
 * Suspense required with cacheComponents.
 */

// WHAT: Route /sign-in page. SCREEN: Centered sign-in card. RISK: High
export default function SignInPage() {
  return (
    <div className="bg-ambient flex min-h-dvh w-full min-w-0 flex-col overflow-x-hidden bg-bg-base">
      <div className="flex w-full min-w-0 flex-1 items-center justify-center px-space-4 py-space-8 sm:px-space-8 sm:py-space-10">
        <Suspense
          fallback={
            <p className="text-body-sm text-text-muted">Loading sign in…</p>
          }
        >
          <div className="flex w-full max-w-md flex-col gap-space-4">
            <SignInResume>
              <SignInCard />
            </SignInResume>
            {/* Disclaimer removed on sign-in; Privacy / Terms links remain. */}
            <LegalFooterLinks showDisclaimer={false} />
          </div>
        </Suspense>
      </div>
    </div>
  );
}
