// WHAT: GoldenSync branded sign-up page (Clerk auth under the card).
// SCREEN: Same Clerk card chrome as /sign-in — logo title overlay, Google + email. RISK: High — registration.
import { Suspense } from "react";

import { SignUp } from "@clerk/nextjs";

import { SignUpBrandHeader } from "@/components/auth/sign-up-brand-header";
import { InstallBanner } from "@/components/install-banner";
import { LegalFooterLinks } from "@/components/legal/legal-footer-links";
import { PageLoader } from "@/components/ui/peg-top-loader";

/**
 * Clerk Sign Up — centered branded card matching /sign-in.
 * Suspense required with cacheComponents.
 */

// WHAT: Route /sign-up page. SCREEN: Centered sign-up card. RISK: High
export default function SignUpPage() {
  return (
    <div className="bg-ambient flex min-h-dvh w-full min-w-0 flex-col overflow-x-hidden bg-bg-base">
      <div className="flex w-full min-w-0 flex-1 items-center justify-center px-space-4 py-space-8 sm:px-space-8 sm:py-space-10">
        <Suspense fallback={<PageLoader fullScreen label="Loading sign up…" />}>
          <div className="flex w-full max-w-[400px] flex-col gap-space-4">
            <InstallBanner />
            {/* WHAT: Branded Sign-Up header overlaid in the exact placement of Clerk's header inside the card. RISK: High — auth. */}
            <div className="relative mx-auto w-full max-w-[400px]">
              <SignUpBrandHeader />
              <SignUp
                forceRedirectUrl="/dashboard"
                appearance={{
                  variables: {
                    colorPrimary: "var(--accent-primary)",
                    colorBackground: "transparent",
                    colorForeground: "var(--text-primary)",
                    colorMutedForeground: "var(--text-muted)",
                    borderRadius: "0.5rem",
                  },
                  elements: {
                    rootBox: "mx-auto w-full",
                    card: "w-full border-0 bg-transparent shadow-none",
                    headerTitle: "invisible",
                    headerSubtitle: "invisible",
                  },
                }}
              />
            </div>
            <LegalFooterLinks showDisclaimer={false} />
          </div>
        </Suspense>
      </div>
    </div>
  );
}
