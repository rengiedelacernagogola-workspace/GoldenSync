"use client";

/**
 * WHAT: Full-screen privacy consent gate for signed-in users missing current consent.
 * HOW: Loads /api/me/consent; blocks app until corePrivacy granted (optional unticked).
 * SCREEN: Overlay on (app) routes; under-18 shows child-friendly notice + guardian box.
 * RISK: High — locks live users until they accept; keep choices equal and unticked.
 */

import Link from "next/link";
import { usePathname } from "next/navigation";
import * as React from "react";

import { Button } from "@/components/core/button";
import { ApiClientError, apiFetch } from "@/lib/api/client";
import {
  INDEPENDENT_APP_DISCLAIMER,
  PRIVACY_NOTICE_VERSION,
} from "@/lib/legal/constants";

type ConsentStatus = {
  noticeVersion: string;
  consentRequired: boolean;
  ageBand: string | null;
};

type AgeBand = "adult" | "under18";

/** Suspense boundary required: usePathname() during static prerender. */
export function ConsentGate({ children }: { children: React.ReactNode }) {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-[40dvh] items-center justify-center px-space-4">
          <p className="text-body-sm text-text-muted">
            Checking privacy settings…
          </p>
        </div>
      }
    >
      <ConsentGateInner>{children}</ConsentGateInner>
    </React.Suspense>
  );
}

function ConsentGateInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [status, setStatus] = React.useState<ConsentStatus | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [corePrivacy, setCorePrivacy] = React.useState(false);
  const [optionalUpdates, setOptionalUpdates] = React.useState(false);
  const [ageBand, setAgeBand] = React.useState<AgeBand | "">("");
  const [guardianAttested, setGuardianAttested] = React.useState(false);

  const loadConsent = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<ConsentStatus>("/api/me/consent");
      setStatus(data);
    } catch (err) {
      setStatus(null);
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Could not load privacy settings.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadConsent();
  }, [loadConsent]);

  async function submit() {
    setError(null);
    if (!corePrivacy) {
      setError("You must accept the Privacy Notice to use GoldenSync.");
      return;
    }
    if (!ageBand) {
      setError("Please say whether you are 18 or older, or under 18.");
      return;
    }
    if (ageBand === "under18" && !guardianAttested) {
      setError(
        "If you are under 18, confirm that a parent or guardian knows you use this app.",
      );
      return;
    }
    setSubmitting(true);
    try {
      const next = await apiFetch<ConsentStatus>("/api/me/consent", {
        method: "POST",
        body: {
          noticeVersion: PRIVACY_NOTICE_VERSION,
          corePrivacy: true,
          optionalProductUpdates: optionalUpdates,
          ageBand,
          guardianAttested:
            ageBand === "under18" ? guardianAttested : undefined,
        },
      });
      setStatus(next);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Could not save consent.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const under18 = ageBand === "under18";
  const onAccountRoute =
    pathname === "/account" || (pathname?.startsWith("/account") ?? false);

  if (status?.consentRequired && onAccountRoute) {
    return <>{children}</>;
  }

  const showGate =
    loading ||
    Boolean(status?.consentRequired) ||
    (status === null && !loading && error !== null);

  /* Always keep route children mounted so Next Instant Navigation can validate
   * segments (e.g. /account). Hide them visually while the gate is up. */
  if (!showGate) {
    return <>{children}</>;
  }

  return (
    <>
      <div className="hidden" aria-hidden>
        {children}
      </div>
      {loading ? (
        <div className="flex min-h-[40dvh] items-center justify-center px-space-4">
          <p className="text-body-sm text-text-muted">
            Checking privacy settings…
          </p>
        </div>
      ) : status === null && error ? (
        <div className="flex min-h-[40dvh] flex-col items-center justify-center gap-space-4 px-space-4">
          <p className="text-body-sm text-danger" role="alert">
            {error}
          </p>
          <Button variant="Secondary" size="md" onClick={() => void loadConsent()}>
            Retry
          </Button>
        </div>
      ) : (
    <div
      data-slot="gs-consent-gate"
      className="bg-ambient flex min-h-dvh w-full justify-center px-space-4 py-space-8"
    >
      <div className="glass-md flex w-full max-w-lg flex-col gap-space-5 rounded-lg border border-border-subtle px-space-5 py-space-6">
        <div className="flex flex-col gap-space-2">
          <p className="text-overline uppercase text-accent-primary">
            Privacy
          </p>
          <h1 className="text-heading-lg text-text-primary">
            Before you continue
          </h1>
          <p className="text-body-sm text-text-secondary">
            {under18
              ? "GoldenSync helps you keep your classes and grades organized. We only use your info for that. Ask a parent or guardian if you are unsure."
              : "Please read the short notice, then choose the options below. Nothing is pre-selected."}
          </p>
        </div>

        <p className="text-caption text-text-muted">{INDEPENDENT_APP_DISCLAIMER}</p>

        <p className="text-body-sm text-text-secondary">
          We collect your account email/name and the study data you enter
          (subjects, plans, notes, scores, schedule, syllabus PDFs) to run
          GoldenSync. Full details:{" "}
          <Link
            href="/privacy"
            className="underline underline-offset-2"
            target="_blank"
          >
            Privacy Notice
          </Link>{" "}
          (version {PRIVACY_NOTICE_VERSION}).
        </p>

        <fieldset className="flex flex-col gap-space-2">
          <legend className="text-body-sm font-medium text-text-primary">
            Age
          </legend>
          <label className="flex items-start gap-space-2 text-body-sm text-text-secondary">
            <input
              type="radio"
              name="ageBand"
              className="mt-1"
              checked={ageBand === "adult"}
              onChange={() => setAgeBand("adult")}
            />
            I am 18 or older
          </label>
          <label className="flex items-start gap-space-2 text-body-sm text-text-secondary">
            <input
              type="radio"
              name="ageBand"
              className="mt-1"
              checked={ageBand === "under18"}
              onChange={() => setAgeBand("under18")}
            />
            I am under 18
          </label>
        </fieldset>

        {under18 ? (
          <label className="flex items-start gap-space-2 text-body-sm text-text-secondary">
            <input
              type="checkbox"
              className="mt-1"
              checked={guardianAttested}
              onChange={(e) => setGuardianAttested(e.target.checked)}
            />
            A parent or guardian knows I use GoldenSync (attestation for v1;
            full guardian consent flow may be added later).
          </label>
        ) : null}

        <label className="flex items-start gap-space-2 text-body-sm text-text-secondary">
          <input
            type="checkbox"
            className="mt-1"
            checked={corePrivacy}
            onChange={(e) => setCorePrivacy(e.target.checked)}
          />
          <span>
            I have read the Privacy Notice and agree to processing needed to
            provide GoldenSync (required).
          </span>
        </label>

        <label className="flex items-start gap-space-2 text-body-sm text-text-secondary">
          <input
            type="checkbox"
            className="mt-1"
            checked={optionalUpdates}
            onChange={(e) => setOptionalUpdates(e.target.checked)}
          />
          <span>
            Optional: contact me about product updates. You can decline and
            still use GoldenSync.
          </span>
        </label>

        {error ? (
          <p className="text-body-sm text-danger" role="alert">
            {error}
          </p>
        ) : null}

        <Button
          variant="Primary"
          size="md"
          disabled={submitting}
          onClick={() => void submit()}
        >
          {submitting ? "Saving…" : "Continue"}
        </Button>
      </div>
    </div>
      )}
    </>
  );
}
