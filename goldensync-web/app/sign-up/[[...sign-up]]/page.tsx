// WHAT: GoldenSync branded sign-up page (Clerk auth under the card).
// SCREEN: Logo title, Google + email/password, green+gold card. RISK: High — registration.
import { Suspense } from "react";

import { SignUpCard } from "@/components/auth/sign-up-card";
import { InstallBanner } from "@/components/install-banner";
import { PageLoader } from "@/components/ui/peg-top-loader";
import { LegalFooterLinks } from "@/components/legal/legal-footer-links";

/**
 * Clerk Sign Up — centered branded card (Google + email/password).
 * Suspense required with cacheComponents.
 */

// WHAT: Route /sign-up page. SCREEN: Centered sign-up card. RISK: High
export default function SignUpPage() {
  return (
    <div className="bg-ambient flex min-h-dvh w-full min-w-0 flex-col overflow-x-hidden bg-bg-base">
      <div className="flex w-full min-w-0 flex-1 items-center justify-center px-space-4 py-space-8 sm:px-space-8 sm:py-space-10">
        <Suspense
          fallback={
            <PageLoader label="Loading sign up…" className="min-h-[260px]" />
          }
        >
          <div className="flex w-full max-w-md flex-col gap-space-4">
            <InstallBanner />
            <SignUpCard />
            {/* Disclaimer removed on sign-up; Privacy / Terms links remain. */}
            <LegalFooterLinks showDisclaimer={false} />
          </div>
        </Suspense>
      </div>
    </div>
  );
}
