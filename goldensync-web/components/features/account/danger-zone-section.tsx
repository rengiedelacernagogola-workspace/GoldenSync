"use client";

/**
 * WHAT: Danger zone — withdraw core consent + account delete (both email-confirm).
 * SCREEN: /account → UserProfile custom page "Danger zone".
 * HOW: Type account email to enable each action; DELETE consent / DELETE account.
 * KEEP: Buttons stay disabled until email matches.
 * RISK: High — core withdraw re-gates; delete is hard wipe.
 */

import * as React from "react";

import { Button, Input } from "@/components/core";
import { deleteAccount } from "@/lib/api/account";
import { ApiClientError, apiFetch } from "@/lib/api/client";

export type DangerZoneSectionProps = {
  accountEmail?: string | null;
  onDeleted?: () => void | Promise<void>;
};

function emailMatches(typed: string, accountEmail: string | null | undefined) {
  const expected = (accountEmail ?? "").trim().toLowerCase();
  return expected.length > 0 && typed.trim().toLowerCase() === expected;
}

export function DangerZoneSection({
  accountEmail = null,
  onDeleted,
}: DangerZoneSectionProps) {
  const [typedWithdraw, setTypedWithdraw] = React.useState("");
  const [typedDelete, setTypedDelete] = React.useState("");
  const [busyDelete, setBusyDelete] = React.useState(false);
  const [busyWithdraw, setBusyWithdraw] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);

  const withdrawMatches = emailMatches(typedWithdraw, accountEmail);
  const deleteMatches = emailMatches(typedDelete, accountEmail);

  async function withdrawCore() {
    if (!withdrawMatches || busyWithdraw) return;
    setBusyWithdraw(true);
    setError(null);
    setMessage(null);
    try {
      await apiFetch("/api/me/consent", {
        method: "DELETE",
        body: { purpose: "core_privacy" },
      });
      setMessage(
        "Core privacy consent withdrawn. You will be asked to review the notice again.",
      );
      window.location.reload();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Withdraw failed.",
      );
    } finally {
      setBusyWithdraw(false);
    }
  }

  async function confirmDelete() {
    if (!deleteMatches || busyDelete) return;
    setBusyDelete(true);
    setError(null);
    try {
      await deleteAccount(typedDelete.trim());
      await onDeleted?.();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Delete failed.",
      );
    } finally {
      setBusyDelete(false);
    }
  }

  return (
    <div
      data-slot="gs-account-danger-zone"
      className="flex w-full flex-col gap-space-4 border-t border-status-error/40 pt-space-4"
    >
      <div className="flex w-full flex-col gap-space-1">
        <h1 className="text-heading-md text-status-error">Danger zone</h1>
        <p className="text-body-sm text-text-muted">
          Irreversible account actions. Proceed carefully.
        </p>
      </div>

      <section className="flex w-full flex-col gap-space-3 border-t border-status-error/20 pt-space-3">
        <div className="flex w-full flex-col gap-space-1">
          <p className="text-ui font-medium text-text-primary">
            Withdraw consent
          </p>
          <p className="text-body-sm text-text-muted">
            Withdrawing core consent locks study features until you accept the
            privacy notice again.
          </p>
        </div>
        <label className="flex w-full max-w-xl flex-col gap-space-1">
          <span className="text-caption text-text-muted">
            Type your account email to confirm
          </span>
          <Input
            size="Desktop"
            type="email"
            autoComplete="off"
            value={typedWithdraw}
            placeholder={accountEmail ?? "you@example.com"}
            onChange={(e) => setTypedWithdraw(e.target.value)}
            aria-label="Confirm email to withdraw core consent"
          />
        </label>
        <Button
          variant="Destructive"
          size="md"
          className="w-full sm:w-fit"
          disabled={!withdrawMatches || busyWithdraw}
          onClick={() => void withdrawCore()}
        >
          {busyWithdraw ? "Withdrawing…" : "Withdraw core consent"}
        </Button>
      </section>

      <section className="flex w-full flex-col gap-space-3 border-t border-status-error/20 pt-space-3">
        <div className="flex w-full flex-col gap-space-1">
          <p className="text-ui font-medium text-text-primary">Delete account</p>
          <p className="text-body-sm text-text-muted">
            Permanently deletes your account and owned data. This cannot be
            undone.
          </p>
        </div>
        <label className="flex w-full max-w-xl flex-col gap-space-1">
          <span className="text-caption text-text-muted">
            Type your account email to confirm
          </span>
          <Input
            size="Desktop"
            type="email"
            autoComplete="off"
            value={typedDelete}
            placeholder={accountEmail ?? "you@example.com"}
            onChange={(e) => setTypedDelete(e.target.value)}
            aria-label="Confirm email to delete account"
          />
        </label>
        <Button
          variant="Destructive"
          size="md"
          className="w-full sm:w-fit"
          disabled={!deleteMatches || busyDelete}
          onClick={() => void confirmDelete()}
        >
          {busyDelete ? "Deleting…" : "Delete account"}
        </Button>
      </section>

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
