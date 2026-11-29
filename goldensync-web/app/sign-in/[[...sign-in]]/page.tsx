// WHAT: Clerk sign-in UI and React Suspense (loading wrapper). RISK: High — authentication.
import { SignIn } from "@clerk/nextjs";
import { Suspense } from "react";

import { SignInResume } from "@/components/auth/sign-in-resume";
import { AuthMarketingPanel } from "@/components/features/auth/auth-marketing-panel";
import { LegalFooterLinks } from "@/components/legal/legal-footer-links";

/**
 * Clerk Sign In — full-viewport marketing + centered auth.
 * Suspense required with cacheComponents.
 */

// WHAT: Route /sign-in page. SCREEN: Full-width marketing above centered Clerk form. RISK: High
export default function SignInPage() {
  return (
    <div className="bg-ambient flex min-h-dvh w-full min-w-0 flex-col overflow-x-hidden bg-bg-base">
      {/* SCREEN: Brand story and feature bullets — full viewport width. */}
      <AuthMarketingPanel />

      {/* WHAT: Soft-lock resume + Clerk-hosted sign-in. HOW: appearance vars match GoldenSync tokens. */}
      <div className="flex w-full min-w-0 flex-1 items-start justify-center px-space-4 pb-space-8 sm:px-space-8 sm:pb-space-10">
        <Suspense
          fallback={
            <p className="text-body-sm text-text-muted">Loading sign in…</p>
          }
        >
          <div className="flex w-full max-w-md flex-col gap-space-4">
            <SignInResume>
              <SignIn
                appearance={{
                  variables: {
                    colorPrimary: "var(--accent-primary)",
                    colorBackground: "var(--bg-muted)",
                    colorForeground: "var(--text-primary)",
                    colorMutedForeground: "var(--text-muted)",
                    colorNeutral: "var(--border-default)",
                    colorInput: "var(--bg-base)",
                    colorInputForeground: "var(--text-primary)",
                    borderRadius: "0.5rem",
                  },
                  elements: {
                    rootBox: "mx-auto w-full max-w-md",
                    card: "w-full border border-border-strong bg-bg-muted shadow-hover",
                    socialButtonsBlockButton:
                      "border border-border-default bg-bg-base text-text-primary hover:bg-bg-subtle",
                    socialButtonsBlockButtonText:
                      "text-text-primary font-medium",
                    socialButtonsProviderIcon: "brightness-100",
                  },
                }}
              />
            </SignInResume>
            <LegalFooterLinks showDisclaimer />
          </div>
        </Suspense>
      </div>
    </div>
  );
}
