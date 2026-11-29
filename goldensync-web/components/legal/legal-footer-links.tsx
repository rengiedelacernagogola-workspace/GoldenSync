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
      className={cn("flex flex-col gap-space-2", className)}
    >
      {showDisclaimer ? (
        <p className="text-pretty text-caption text-text-muted">
          {INDEPENDENT_APP_DISCLAIMER}
        </p>
      ) : null}
      <nav
        aria-label="Legal"
        className="flex flex-wrap items-center gap-x-space-3 gap-y-space-1 text-caption text-text-muted"
      >
        <Link
          href="/privacy"
          className="underline-offset-2 hover:text-text-secondary hover:underline"
        >
          Privacy Notice
        </Link>
        <Link
          href="/terms"
          className="underline-offset-2 hover:text-text-secondary hover:underline"
        >
          Terms of Use
        </Link>
      </nav>
    </div>
  );
}
