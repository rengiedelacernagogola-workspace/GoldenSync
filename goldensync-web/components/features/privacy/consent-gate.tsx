"use client";

/**
 * WHAT: Full-screen privacy consent gate for signed-in users missing current consent.
 * HOW: Loads /api/me/consent; blocks app until corePrivacy granted (optional unticked).
 * SCREEN: Overlay on (app) routes; centered PRIVACY title; under-18 shows guardian box.
 * KEEP: Show once per notice version (Option A) — not every login after accept.
 * RISK: High — locks live users until they accept; keep choices equal and unticked.
 */

import Link from "next/link";
import { usePathname } from "next/navigation";
import * as React from "react";

import { Button } from "@/components/core/button";
import { Checkbox } from "@/components/core/checkbox";
import { SegmentedControl } from "@/components/core/segmented-control";
import { ApiClientError, apiFetch } from "@/lib/api/client";
import {
  INDEPENDENT_APP_DISCLAIMER,
  PRIVACY_NOTICE_VERSION,
} from "@/lib/legal/constants";
import { cn } from "@/lib/utils";

type ConsentStatus = {
  noticeVersion: string;
  consentRequired: boolean;
  ageBand: string | null;
};

type AgeBand = "adult" | "under18";

const AGE_OPTIONS = [
  { value: "adult", label: "18 or older" },
  { value: "under18", label: "Under 18" },
] as const;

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
          <Button
            variant="Secondary"
            size="md"
            onClick={() => void loadConsent()}
          >
            Retry
          </Button>
        </div>
      ) : (
        <div
          data-slot="gs-consent-gate"
          className="bg-ambient flex min-h-dvh w-full items-center justify-center px-space-4 py-space-8"
        >
          {/* WHAT: Formal auth-style card — same shell as sign-in resume. */}
          <div className="flex w-full max-w-md flex-col gap-space-5 rounded-lg border border-border-strong bg-bg-muted p-space-5 shadow-hover sm:p-space-6">
            <div className="flex flex-col gap-space-2 text-center">
              {/* EDIT: Title + tagline — keep centered per product request. */}
              <h1 className="text-heading-lg text-balance text-text-primary uppercase tracking-wide">
                PRIVACY AND POLICY NOTICE
              </h1>
              <p className="text-body-sm text-text-secondary">
                GoldenSync make your classes and grades organized.
              </p>
            </div>

            <div className="rounded-md border border-border-subtle bg-bg-subtle px-space-4 py-space-3">
              <p className="text-caption text-text-muted">
                {INDEPENDENT_APP_DISCLAIMER}
              </p>
            </div>

            <p className="text-center text-body-sm text-text-secondary">
              Full details:{" "}
              <Link
                href="/privacy"
                className="underline underline-offset-2"
                target="_blank"
              >
                Privacy Notice
              </Link>{" "}
              (version {PRIVACY_NOTICE_VERSION}).
            </p>

            {/* WHAT: Age required — red until chosen, gold when selected (gate-only). */}
            <div className="flex flex-col gap-space-2">
              <p className="text-caption uppercase tracking-wide text-text-muted">
                Age
              </p>
              <SegmentedControl
                className={cn(
                  "w-full [&_[data-slot=gs-segment]]:flex-1",
                  /* Unselected = red; selected = gold (consent gate only). */
                  "[&_[data-slot=gs-segment][data-state=Default]]:border-status-error",
                  "[&_[data-slot=gs-segment][data-state=Default]]:bg-status-error/10",
                  "[&_[data-slot=gs-segment][data-state=Default]]:text-status-error",
                  "[&_[data-slot=gs-segment][data-state=Default]]:hover:text-status-error",
                  "[&_[data-slot=gs-segment][data-state=Active]]:border-brand-gold",
                  "[&_[data-slot=gs-segment][data-state=Active]]:bg-brand-gold/20",
                  "[&_[data-slot=gs-segment][data-state=Active]]:text-brand-gold",
                )}
                aria-label="Age (required)"
                aria-required={true}
                options={[...AGE_OPTIONS]}
                value={ageBand}
                onValueChange={(v) => {
                  setAgeBand(v as AgeBand);
                  if (v !== "under18") setGuardianAttested(false);
                }}
              />
            </div>

            {/* WHAT: Consent checkboxes — core required; optional stays unticked. */}
            <div className="flex flex-col gap-space-3">
              {under18 ? (
                <ConsentCheckRow
                  checked={guardianAttested}
                  onCheckedChange={setGuardianAttested}
                  required
                  ariaLabel="Parent or guardian attestation (required)"
                >
                  A parent or guardian knows I use GoldenSync (attestation for
                  v1; full guardian consent flow may be added later).
                </ConsentCheckRow>
              ) : null}

              <ConsentCheckRow
                checked={corePrivacy}
                onCheckedChange={setCorePrivacy}
                required
                ariaLabel="Accept Privacy Notice (required)"
              >
                I have read the Privacy Notice and agree to processing needed to
                provide GoldenSync (required).
              </ConsentCheckRow>

              <ConsentCheckRow
                checked={optionalUpdates}
                onCheckedChange={setOptionalUpdates}
                ariaLabel="Optional product updates"
              >
                Optional: contact me about product updates. You can decline and
                still use GoldenSync.
              </ConsentCheckRow>
            </div>

            {error ? (
              <p className="text-body-sm text-danger" role="alert">
                {error}
              </p>
            ) : null}

            <Button
              variant="Primary"
              size="md"
              className="w-full"
              disabled={submitting || !ageBand}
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

/** WHAT: Core Checkbox + wrapping legal copy (Checkbox label is nowrap-only). */
function ConsentCheckRow({
  checked,
  onCheckedChange,
  ariaLabel,
  required = false,
  children,
}: {
  checked: boolean;
  onCheckedChange: (next: boolean) => void;
  ariaLabel: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-space-1">
      <Checkbox
        hasLabel={false}
        checked={checked}
        onCheckedChange={(next) => onCheckedChange(next === true)}
        aria-label={ariaLabel}
        aria-required={required || undefined}
        className="shrink-0"
      />
      <p className="min-w-0 flex-1 pt-space-2 text-body-sm text-text-secondary">
        {children}
      </p>
    </div>
  );
}
