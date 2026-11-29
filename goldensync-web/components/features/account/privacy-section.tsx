"use client";

/**
 * WHAT: Account privacy controls — notice links, optional consent withdraw, DPO.
 * SCREEN: /account Privacy section.
 * RISK: Medium — withdraw core re-opens consent gate.
 */

import Link from "next/link";
import * as React from "react";

import { Button } from "@/components/core/button";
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

  async function withdraw(purpose: "core_privacy" | "optional_product_updates") {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const next = await apiFetch<ConsentStatus>("/api/me/consent", {
        method: "DELETE",
        body: { purpose },
      });
      setStatus(next);
      setMessage(
        purpose === "core_privacy"
          ? "Core privacy consent withdrawn. You will be asked to review the notice again."
          : "Optional product-update consent withdrawn. Core features still work.",
      );
      if (purpose === "core_privacy") {
        window.location.reload();
      }
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Withdraw failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="flex w-full flex-col gap-space-3 border-t border-border-subtle pt-space-6">
      <div className="flex w-full flex-col gap-space-1">
        <h3 className="text-heading-md text-text-primary">Privacy</h3>
        <p className="text-body-sm text-text-muted">
          Notice version {PRIVACY_NOTICE_VERSION}.{" "}
          <Link href="/privacy" className="underline underline-offset-2">
            Privacy Notice
          </Link>
          {" · "}
          <Link href="/terms" className="underline underline-offset-2">
            Terms of Use
          </Link>
        </p>
      </div>

      <p className="text-body-sm text-text-secondary">
        DPO: {DPO_DISPLAY_NAME} — {DPO_CONTACT_EMAIL}. Complaints:{" "}
        <a
          href={NPC_COMPLAINTS_URL}
          className="underline underline-offset-2"
          target="_blank"
          rel="noreferrer"
        >
          NPC
        </a>
        .
      </p>

      {status ? (
        <ul className="flex flex-col gap-space-1 text-body-sm text-text-secondary">
          <li>
            Core consent:{" "}
            {status.consentAt
              ? `accepted ${new Date(status.consentAt).toLocaleString()}`
              : "not accepted"}
            {status.consentNoticeVersion
              ? ` (notice ${status.consentNoticeVersion})`
              : ""}
          </li>
          <li>
            Optional updates:{" "}
            {status.optionalUpdatesAt
              ? `accepted ${new Date(status.optionalUpdatesAt).toLocaleString()}`
              : "not accepted"}
          </li>
          <li>Age band: {status.ageBand ?? "not set"}</li>
        </ul>
      ) : null}

      <div className="flex flex-col gap-space-2 sm:flex-row sm:flex-wrap">
        <Button
          variant="Secondary"
          size="md"
          disabled={busy || !status?.optionalUpdatesAt}
          onClick={() => void withdraw("optional_product_updates")}
        >
          Withdraw optional updates
        </Button>
        <Button
          variant="Destructive"
          size="md"
          disabled={busy || !status?.consentAt}
          onClick={() => void withdraw("core_privacy")}
        >
          Withdraw core consent
        </Button>
      </div>

      {message ? (
        <p className="text-body-sm text-text-secondary">{message}</p>
      ) : null}
      {error ? (
        <p className="text-body-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}
