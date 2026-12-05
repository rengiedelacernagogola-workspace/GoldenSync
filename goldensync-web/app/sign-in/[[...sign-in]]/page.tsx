// WHAT: GoldenSync branded sign-in page (Clerk auth under the card).
// SCREEN: Logo title, email+password+forgot, green+gold card. RISK: High — authentication.
import { Suspense } from "react";

import { SignIn } from "@clerk/nextjs";

import { SignInResume } from "@/components/auth/sign-in-resume";
import { SignInBrandHeader } from "@/components/auth/sign-in-brand-header";
import { InstallBanner } from "@/components/install-banner";
import { LegalFooterLinks } from "@/components/legal/legal-footer-links";
import { PageLoader } from "@/components/ui/peg-top-loader";

/**
 * Clerk Sign In — centered branded card (resume or email/password form).
 * Suspense required with cacheComponents.
 */

// WHAT: Route /sign-in page. SCREEN: Centered sign-in card. RISK: High
export default function SignInPage() {
  return (
    <div className="bg-ambient flex min-h-dvh w-full min-w-0 flex-col overflow-x-hidden bg-bg-base">
      <div className="flex w-full min-w-0 flex-1 items-center justify-center px-space-4 py-space-8 sm:px-space-8 sm:py-space-10">
        <Suspense fallback={<PageLoader fullScreen label="Loading sign in…" />}>
          {/* WHAT: Branded Sign-In header ("Sign in to GoldenSync" with BrandWordmark) overlaid in the exact placement of Clerk's header inside the card. RISK: High — auth. */}
          <div className="flex w-full max-w-[400px] flex-col gap-space-4">
            <InstallBanner className="mx-auto" />
            <SignInResume
              footer={<LegalFooterLinks showDisclaimer={false} />}
            >
              <div className="relative mx-auto w-full max-w-[400px]">
                <SignInBrandHeader />
                <SignIn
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
            </SignInResume>
          </div>
        </Suspense>
      </div>
    </div>
  );
}
