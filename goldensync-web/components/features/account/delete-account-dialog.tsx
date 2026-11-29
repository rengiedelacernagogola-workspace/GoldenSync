"use client";

// WHAT: Modal that confirms permanent account deletion (all subjects wiped).
// SCREEN: Centered modal — user must type account email to enable delete.
// HOW: Calls DELETE /api/me with confirmEmail; parent onDeleted after success.
// RISK: Destructive — Confirm stays disabled until email matches.

/**
 * DeleteAccountDialog — confirm account wipe (Figma `144:4409`, UI-100).
 * FLOW: type email → DELETE /api/me → onDeleted (sign out).
 */

import * as React from "react";

import { Backdrop } from "@/components/core/backdrop";
import { Button } from "@/components/core/button";
import { FormField } from "@/components/core/form-field";
import { Modal } from "@/components/core/modal";
import { ApiClientError } from "@/lib/api/client";
import { deleteAccount } from "@/lib/api/account";

export interface DeleteAccountDialogProps {
  open?: boolean;
  onClose?: () => void;
  onDeleted?: () => void;
  /** Signed-in account email — must match confirmEmail on the server. */
  accountEmail?: string | null;
}

/** Destructive confirm — Confirm stays disabled until typed email matches. */
export function DeleteAccountDialog({
  open = false,
  onClose,
  onDeleted,
  accountEmail = null,
}: DeleteAccountDialogProps) {
  const [typed, setTyped] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const expected = (accountEmail ?? "").trim().toLowerCase();
  const matches =
    expected.length > 0 && typed.trim().toLowerCase() === expected;

  React.useEffect(() => {
    if (!open) {
      setTyped("");
      setError(null);
      setBusy(false);
    }
  }, [open]);

  if (!open) return null;

  async function confirmDelete() {
    if (!matches || busy) return;
    setBusy(true);
    setError(null);
    try {
      await deleteAccount(typed.trim());
      onDeleted?.();
      onClose?.();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Delete failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div data-slot="gs-delete-account-dialog" className="fixed inset-0 z-50">
      <Backdrop onDismiss={busy ? undefined : onClose} />
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-space-4">
        <div className="pointer-events-auto w-full max-w-md">
          <Modal
            title="Delete account"
            description="Permanently deletes your account, subjects, notes, schedule, and uploaded syllabus files. Type your account email to confirm."
            onClose={busy ? undefined : onClose}
            footer={
              <>
                <Button
                  variant="Secondary"
                  size="md"
                  disabled={busy}
                  onClick={onClose}
                >
                  Cancel
                </Button>
                <Button
                  variant="Destructive"
                  size="md"
                  disabled={!matches || busy}
                  onClick={() => void confirmDelete()}
                >
                  {busy ? "Deleting…" : "Delete account"}
                </Button>
              </>
            }
          >
            <FormField
              label="Account email"
              required
              inputProps={{
                value: typed,
                placeholder: accountEmail ?? "you@example.com",
                onChange: (e) => setTyped(e.target.value),
                autoComplete: "off",
                type: "email",
              }}
            />
            {error ? (
              <p className="mt-space-2 text-body-sm text-danger" role="alert">
                {error}
              </p>
            ) : null}
          </Modal>
        </div>
      </div>
    </div>
  );
}
