"use client";

// WHAT: Floating glass Base UI AlertDialog that confirms permanent account deletion (all subjects wiped).
// SCREEN: Centered modal — user must type account email to enable delete.
// HOW: Calls DELETE /api/me with confirmEmail; parent onDeleted after success.
// RISK: Destructive — Confirm stays disabled until email matches.

/**
 * DeleteAccountDialog — confirm account wipe (Figma `144:4409`, UI-100).
 * FLOW: type email → DELETE /api/me → onDeleted (sign out).
 */

import * as React from "react";

import { FormField } from "@/components/core/form-field";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
  // WHAT: Ref to focus the Cancel button first when the dialog opens. RISK: Low.
  const cancelRef = React.useRef<HTMLButtonElement>(null);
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
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !busy) onClose?.();
      }}
    >
      <AlertDialogContent
        data-slot="gs-delete-account-dialog"
        initialFocus={cancelRef}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>Delete account</AlertDialogTitle>
          <AlertDialogDescription>
            Permanently deletes your account, subjects, notes, schedule, and
            uploaded syllabus files. Type your account email to confirm.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="mt-5 w-full min-w-0 text-left">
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
            <p className="mt-space-2 text-body-sm text-[#fca5a5]" role="alert">
              {error}
            </p>
          ) : null}
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel ref={cancelRef} disabled={busy}>
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={!matches || busy}
            onClick={() => void confirmDelete()}
          >
            {busy ? "Deleting..." : "Delete account"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
