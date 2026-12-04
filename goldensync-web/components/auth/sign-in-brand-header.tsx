"use client";

// WHAT: Branded "Sign in to GoldenSync" heading that sits in the same spot as Clerk's hidden card title.
// HOW: Renders only while Clerk is loaded and the user is signed out; once signed in (post-login redirect) it unmounts so it cannot float over the footer.
// SCREEN: /sign-in card header. EDIT: Copy, font, or top offset (top-8 matches Clerk's header padding).
// KEEP: Visually hidden Clerk title stays in place (invisible) so the card's own spacing does not change.
// RISK: Low — presentational only; does not touch auth logic.

import { useAuth } from "@clerk/nextjs";

import { BrandWordmark } from "@/components/brand/brand-wordmark";

export function SignInBrandHeader() {
  const { isLoaded, isSignedIn } = useAuth();

  if (!isLoaded || isSignedIn) return null;

  return (
    <div className="pointer-events-none absolute inset-x-0 top-8 z-10 flex flex-col items-center gap-1 px-8 text-center">
      <h1 className="font-display text-[1.0625rem] font-bold tracking-tight text-white">
        Sign in to <BrandWordmark className="font-display font-bold" />
      </h1>
      <p className="text-[13px] text-text-muted">
        Welcome back! Please sign in to continue
      </p>
    </div>
  );
}
