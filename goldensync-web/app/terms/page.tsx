/**
 * WHAT: Terms of Use (BEST practice) — acceptable use, accounts, content, takedown.
 * SCREEN: Public /terms.
 * KEEP: PLACEHOLDER markers for legal review.
 * RISK: Medium — not a substitute for lawyer review.
 */

import Link from "next/link";

import { BrandWordmark } from "@/components/brand/brand-wordmark";
import { LegalFooterLinks } from "@/components/legal/legal-footer-links";
import {
  DPO_CONTACT_EMAIL,
  INDEPENDENT_APP_DISCLAIMER,
  SYLLABUS_OUTDATED_NOTICE,
} from "@/lib/legal/constants";

export default function TermsOfUsePage() {
  return (
    <main className="bg-ambient mx-auto flex w-full max-w-3xl flex-col gap-space-6 px-space-4 py-space-8 sm:px-space-8">
      <header className="flex flex-col gap-space-2">
        <BrandWordmark
          as="p"
          className="text-overline uppercase tracking-[0.14em]"
        />
        <h1 className="text-display-sm text-text-primary">Terms of Use</h1>
        <p className="text-body-sm text-text-muted">
          Working terms for the independent GoldenSync app. Have counsel review
          before treating them as final.
        </p>
      </header>

      <p className="rounded-md border border-border-subtle bg-bg-muted px-space-4 py-space-3 text-body-sm text-text-secondary">
        {INDEPENDENT_APP_DISCLAIMER}
      </p>

      <section className="flex flex-col gap-space-2">
        <h2 className="text-heading-md text-text-primary">Accounts</h2>
        <p className="text-body-sm text-text-secondary">
          You are responsible for your sign-in credentials (managed by Clerk)
          and for data you enter. Do not share accounts. We may suspend accounts
          that abuse the service or upload unlawful material.
        </p>
      </section>

      <section className="flex flex-col gap-space-2">
        <h2 className="text-heading-md text-text-primary">Acceptable use</h2>
        <ul className="list-disc space-y-1 pl-space-5 text-body-sm text-text-secondary">
          <li>Use GoldenSync for personal academic planning only.</li>
          <li>Do not upload content you are not allowed to use.</li>
          <li>Do not attempt to access other users&apos; data.</li>
          <li>Do not scrape or attack the service.</li>
        </ul>
      </section>

      <section className="flex flex-col gap-space-2">
        <h2 className="text-heading-md text-text-primary">Syllabus content</h2>
        <p className="text-body-sm text-text-secondary">
          {SYLLABUS_OUTDATED_NOTICE} Record source, author, and permission where
          prompted. To report a syllabus for takedown, email{" "}
          <a
            href={`mailto:${DPO_CONTACT_EMAIL}`}
            className="underline underline-offset-2"
          >
            {DPO_CONTACT_EMAIL}
          </a>{" "}
          with the subject code and reason.
        </p>
      </section>

      <section className="flex flex-col gap-space-2">
        <h2 className="text-heading-md text-text-primary">Termination</h2>
        <p className="text-body-sm text-text-secondary">
          You may delete your account anytime from Account settings. Deletion
          removes your application data subject to lawful retention and backup
          cycles described in the Privacy Notice.
        </p>
      </section>

      <p className="text-body-sm text-text-muted">
        <Link href="/privacy" className="underline underline-offset-2">
          Privacy Notice
        </Link>
        {" · "}
        <Link href="/sign-in" className="underline underline-offset-2">
          Sign in
        </Link>
      </p>

      <LegalFooterLinks />
    </main>
  );
}
