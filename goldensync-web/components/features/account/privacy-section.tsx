"use client";

/**
 * WHAT: Account Privacy & consent page — notice, core status, optional updates, DPO.
 * SCREEN: /account → UserProfile custom page "Privacy & consent".
 * HOW: GET/POST/DELETE /api/me/consent; core withdraw lives in Danger zone.
 * RISK: Medium — optional grant re-stamps core consent via grantConsent.
 */

import Link from "next/link";
import * as React from "react";

import { ApiClientError, apiFetch } from "@/lib/api/client";
import {
  DPO_CONTACT_EMAIL,
  DPO_DISPLAY_NAME,
  NPC_COMPLAINTS_URL,
  PRIVACY_NOTICE_VERSION,
} from "@/lib/legal/constants";

type ConsentStatus = {
  consentRequired: boolean;
  consentAt: string | null;
  optionalUpdatesAt: string | null;
  ageBand: string | null;
  consentNoticeVersion: string | null;
};

export function PrivacySection() {
  const [status, setStatus] = React.useState<ConsentStatus | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  async function refresh() {
    const data = await apiFetch<ConsentStatus>("/api/me/consent");
    setStatus(data);
  }

  React.useEffect(() => {
    void refresh().catch(() => {
      setError("Could not load privacy settings.");
    });
  }, []);

  async function setOptionalUpdates(checked: boolean) {
    if (!status || busy) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      if (!checked) {
        const next = await apiFetch<ConsentStatus>("/api/me/consent", {
          method: "DELETE",
          body: { purpose: "optional_product_updates" },
        });
        setStatus(next);
        setMessage("Optional product-update consent withdrawn.");
        return;
      }

      const ageBand =
        status.ageBand === "adult" || status.ageBand === "under18"
          ? status.ageBand
          : null;
      if (!ageBand) {
        setError(
          "Complete core privacy consent first (age band required), then retry.",
        );
        return;
      }
      if (!status.consentAt) {
        setError("Accept core privacy consent before enabling updates.");
        return;
      }

      const next = await apiFetch<ConsentStatus>("/api/me/consent", {
        method: "POST",
        body: {
          noticeVersion: PRIVACY_NOTICE_VERSION,
          corePrivacy: true,
          optionalProductUpdates: true,
          ageBand,
          guardianAttested: ageBand === "under18" ? true : undefined,
        },
      });
      setStatus(next);
      setMessage("Optional product updates enabled.");
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Could not update optional consent.",
      );
    } finally {
      setBusy(false);
    }
  }

  const optionalOn = Boolean(status?.optionalUpdatesAt);

  return (
    <div
      data-slot="gs-account-privacy"
      className="flex w-full flex-col gap-space-4"
    >
      <div className="flex w-full flex-col gap-space-1">
        <h1 className="text-heading-md text-text-primary">Privacy & consent</h1>
        <p className="text-body-sm text-text-muted">
          Notice version {PRIVACY_NOTICE_VERSION}.{" "}
          <Link
            href="/privacy"
            className="text-accent-primary underline underline-offset-2"
          >
            Privacy Notice
          </Link>
          {" · "}
          <Link
            href="/terms"
            className="text-accent-primary underline underline-offset-2"
          >
            Terms of Use
          </Link>
        </p>
      </div>

      <div className="flex w-full flex-col gap-space-3 border-t border-border-subtle pt-space-4">
        <div className="flex flex-wrap items-center gap-space-2">
          <span className="text-body-sm text-text-secondary">Core consent</span>
          {status?.consentAt ? (
            <>
              <span className="rounded-md bg-accent-primary/20 px-space-2 py-0.5 text-caption font-medium text-accent-primary">
                Active
              </span>
              <span className="text-body-sm text-text-muted">
                Accepted {new Date(status.consentAt).toLocaleString()}
              </span>
            </>
          ) : (
            <span className="text-body-sm text-text-muted">Not accepted</span>
          )}
        </div>

        <label className="flex cursor-pointer items-start gap-space-2 text-body-sm text-text-secondary">
          <input
            type="checkbox"
            className="mt-1 size-4 accent-[var(--accent-primary)]"
            checked={optionalOn}
            disabled={busy || !status}
            onChange={(e) => void setOptionalUpdates(e.target.checked)}
          />
          <span>
            Send me product tips and updates
            {!optionalOn ? " (not accepted)" : ""}
          </span>
        </label>
      </div>

      <div className="flex w-full flex-col gap-space-1 border-t border-border-subtle pt-space-4">
        <p className="text-body-sm font-medium text-text-primary">
          Data Protection Officer
        </p>
        <p className="text-body-sm text-text-secondary">
          {DPO_DISPLAY_NAME} — {DPO_CONTACT_EMAIL}
        </p>
        <p className="text-body-sm text-text-muted">
          Complaints:{" "}
          <a
            href={NPC_COMPLAINTS_URL}
            className="text-accent-primary underline underline-offset-2"
            target="_blank"
            rel="noreferrer"
          >
            NPC
          </a>
        </p>
      </div>

      {message ? (
        <p className="text-body-sm text-text-secondary">{message}</p>
      ) : null}
      {error ? (
        <p className="text-body-sm text-status-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
