/**
 * WHAT: Full Privacy Notice page (RA 10173-oriented disclosure).
 * SCREEN: Public /privacy — linked from auth, consent gate, Account.
 * KEEP: PLACEHOLDER — BLOCKS RELEASE markers until DPO fills real retention/basis text.
 * RISK: Medium — notice must match code behavior.
 */

import Link from "next/link";

import { BrandWordmark } from "@/components/brand/brand-wordmark";
import { LegalFooterLinks } from "@/components/legal/legal-footer-links";
import {
  DPO_CONTACT_EMAIL,
  DPO_DISPLAY_NAME,
  INDEPENDENT_APP_DISCLAIMER,
  NPC_COMPLAINTS_URL,
  PIC_NAME,
  PRIVACY_NOTICE_VERSION,
} from "@/lib/legal/constants";
import { limits } from "@/lib/config/limits";

export default function PrivacyNoticePage() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="bg-ambient gs-safe-shell mx-auto flex w-full flex-col gap-space-6 py-space-8 outline-none sm:px-space-8 md:max-w-[72ch]"
    >
      <header className="flex flex-col gap-space-2">
        <BrandWordmark
          as="p"
          className="text-overline uppercase tracking-[0.14em]"
        />
        <h1 className="text-display-sm text-text-primary">Privacy Notice</h1>
        <p className="text-body-sm text-text-muted">
          Version {PRIVACY_NOTICE_VERSION}. Independent app — not an official
          CSU system.
        </p>
      </header>

      <p className="gs-glass rounded-[24px] p-space-4 text-body-sm text-text-secondary sm:p-space-6">
        {INDEPENDENT_APP_DISCLAIMER}
      </p>

      <section className="flex flex-col gap-space-2">
        <h2 className="text-heading-md text-text-primary">Controller</h2>
        <p className="text-body-sm text-text-secondary">
          Personal Information Controller: {PIC_NAME}.
        </p>
      </section>

      <section className="flex flex-col gap-space-2">
        <h2 className="text-heading-md text-text-primary">Data we collect</h2>
        <ul className="list-disc space-y-1 pl-space-5 text-body-sm text-text-secondary">
          <li>Account: email, name (via Clerk sign-in), optional birthday in Clerk profile metadata.</li>
          <li>Study data you enter: semesters, subjects, outcomes, plans, notes, checklist items, scores, schedule.</li>
          <li>Syllabus PDFs you upload (stored in object storage) and parse results.</li>
          <li>Drafts, activity history, and short-lived API cache keys.</li>
          <li>Consent records (who, what, when, notice version).</li>
          <li>Calculator scores may stay in your browser local storage only.</li>
        </ul>
      </section>

      <section className="flex flex-col gap-space-2">
        <h2 className="text-heading-md text-text-primary">Purpose</h2>
        <p className="text-body-sm text-text-secondary">
          Provide personal semester planning, syllabus sync, notes, schedule, and
          grade tracking for students. Optional product-update contact if you
          separately consent.
        </p>
      </section>

      <section className="flex flex-col gap-space-2">
        <h2 className="text-heading-md text-text-primary">Lawful basis</h2>
        <p className="text-body-sm text-text-secondary">
          Core account and study-data processing relies on your consent given in
          the in-app Privacy Notice gate (version stamped on your account).
          Optional product-update contact uses a separate, unticked consent and
          is not required to use GoldenSync. Withdrawal of core consent pauses
          use until you consent again. Have the DPO re-confirm this mapping
          whenever purposes change.
        </p>
      </section>

      <section className="flex flex-col gap-space-2">
        <h2 className="text-heading-md text-text-primary">Recipients</h2>
        <ul className="list-disc space-y-1 pl-space-5 text-body-sm text-text-secondary">
          <li>Clerk — authentication and account profile.</li>
          <li>Neon / Postgres host — application database.</li>
          <li>Vercel — hosting, Blob storage for syllabus PDFs, cron jobs.</li>
          <li>Optional Trigger.dev — background jobs if enabled.</li>
        </ul>
      </section>

      <section className="flex flex-col gap-space-2">
        <h2 className="text-heading-md text-text-primary">Storage and retention</h2>
        <ul className="list-disc space-y-1 pl-space-5 text-body-sm text-text-secondary">
          <li>Account and study data: until you delete your account (cascade).</li>
          <li>Archived subjects: hard-deleted after {limits.ARCHIVE_RESTORE_DAYS} days.</li>
          <li>Soft-deleted notes: purged after {limits.NOTE_SOFT_DELETE_DAYS} days.</li>
          <li>Activity events: purged after 90 days.</li>
          <li>Drafts: {limits.DRAFT_TTL_DAYS} days; ingest parse JSON: {limits.INGEST_RESULT_TTL_HOURS} hours.</li>
          <li>Syllabus PDFs: removed when you delete your account (best effort).</li>
          <li>
            Database backups follow the Neon/Vercel provider schedule. A restore
            drill must be documented by the operator (see legal working papers).
            Backups may retain copies briefly after account deletion until those
            snapshots expire.
          </li>
        </ul>
      </section>

      <section className="flex flex-col gap-space-2">
        <h2 className="text-heading-md text-text-primary">Your rights</h2>
        <p className="text-body-sm text-text-secondary">
          You may view and correct profile data (Account), download a copy of
          your data (Export), delete your account, and withdraw consent (Account
          → Privacy). Withdrawing core privacy consent pauses app use until you
          consent again.
        </p>
      </section>

      <section className="flex flex-col gap-space-2">
        <h2 className="text-heading-md text-text-primary">Children</h2>
        <p className="text-body-sm text-text-secondary">
          Users under 18 may use GoldenSync. You must attest age and, if under
          18, that a parent or guardian knows you use the app. A child-friendly
          short notice appears in the consent gate. Birthday is optional and not
          required for age attestation.
        </p>
      </section>

      <section className="flex flex-col gap-space-2">
        <h2 className="text-heading-md text-text-primary">DPO and complaints</h2>
        <p className="text-body-sm text-text-secondary">
          Data Protection Officer: {DPO_DISPLAY_NAME}. Contact:{" "}
          <a
            href={`mailto:${DPO_CONTACT_EMAIL}`}
            className="font-medium text-text-primary underline underline-offset-2"
          >
            {DPO_CONTACT_EMAIL}
          </a>
          .
        </p>
        <p className="text-body-sm text-text-secondary">
          You may also complain to the National Privacy Commission:{" "}
          <a
            href={NPC_COMPLAINTS_URL}
            className="underline underline-offset-2"
            target="_blank"
            rel="noreferrer"
          >
            privacy.gov.ph
          </a>
          .
        </p>
      </section>

      <p className="text-body-sm text-text-muted">
        <Link href="/sign-in" className="underline underline-offset-2">
          Back to sign in
        </Link>
        {" · "}
        <Link href="/terms" className="underline underline-offset-2">
          Terms of Use
        </Link>
      </p>

      <LegalFooterLinks />
    </main>
  );
}
