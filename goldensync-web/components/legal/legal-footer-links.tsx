/**
 * WHAT: Compact Privacy / Terms links for auth pages and legal layouts.
 * SCREEN: Sign-in, sign-up, privacy, terms footers.
 * RISK: Low — navigation only.
 */

import Link from "next/link";

import { INDEPENDENT_APP_DISCLAIMER } from "@/lib/legal/constants";
import { cn } from "@/lib/utils";

export function LegalFooterLinks({
  className,
  showDisclaimer = false,
}: {
  className?: string;
  showDisclaimer?: boolean;
}) {
  return (
    <div
      data-slot="gs-legal-footer"
      className={cn(
        "flex w-full flex-col items-center gap-space-3 text-center",
        className,
      )}
    >
      {showDisclaimer ? (
        <p className="max-w-sm text-pretty text-caption text-text-muted">
          {INDEPENDENT_APP_DISCLAIMER}
        </p>
      ) : null}
      <nav
        aria-label="Legal"
        className="flex flex-wrap items-center justify-center gap-x-space-2 text-caption text-text-muted"
      >
        <Link
          href="/privacy"
          className="inline-flex min-h-11 items-center px-2 py-2 underline-offset-2 hover:text-text-secondary hover:underline"
        >
          Privacy Notice
        </Link>
        <span aria-hidden className="text-text-muted/60">
          ·
        </span>
        <Link
          href="/terms"
          className="inline-flex min-h-11 items-center px-2 py-2 underline-offset-2 hover:text-text-secondary hover:underline"
        >
          Terms of Use
        </Link>
      </nav>
      <p className="text-caption text-text-muted">2026 GoldenSync</p>
    </div>
  );
}
