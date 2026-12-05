"use client";

/**
 * WHAT: Birthday field stored in Clerk unsafeMetadata.
 * SCREEN: Account → Profile (above UserProfile or with Profile).
 * HOW: useUser + user.update({ unsafeMetadata.birthday }).
 * RISK: Low — client-writable metadata; not for secrets.
 */

import { useUser } from "@clerk/nextjs";
import * as React from "react";

import { Button, Input } from "@/components/core";
import { birthdaySchema } from "@/lib/validation/account";
import { FIELD_PLACEHOLDERS } from "@/lib/ui/field-placeholders";

function birthdayFromMetadata(raw: unknown): string {
  if (raw == null || typeof raw !== "object" || Array.isArray(raw)) return "";
  const value = (raw as Record<string, unknown>).birthday;
  return typeof value === "string" ? value : "";
}

/** Compact birthday row for the Account Profile view. */
export function BirthdayField() {
  const { isLoaded, isSignedIn, user } = useUser();
  const [birthday, setBirthday] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!user) {
      setBirthday("");
      return;
    }
    setBirthday(birthdayFromMetadata(user.unsafeMetadata));
  }, [user]);

  async function saveBirthday() {
    if (!user) return;
    const check = birthdaySchema.safeParse(birthday);
    if (!check.success) {
      setError(check.error.issues[0]?.message ?? "Use a valid date.");
      setMessage(null);
      return;
    }
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await user.update({
        unsafeMetadata: {
          ...user.unsafeMetadata,
          birthday: birthday.trim(),
        },
      });
      setMessage("Birthday saved.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save birthday.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (!isLoaded || !isSignedIn || !user) return null;

  return (
    <section
      data-slot="gs-account-birthday"
      className="flex w-full flex-col gap-space-3 border-b border-border-subtle pb-space-5"
    >
      <h3 className="text-heading-md text-text-primary">Birthday</h3>
      <div className="flex w-full flex-col gap-space-3 sm:flex-row sm:items-end">
        <label className="flex min-w-0 flex-1 flex-col gap-space-1">
          <span className="text-caption text-text-muted">Date of birth</span>
          <Input
            size="Desktop"
            type="date"
            value={birthday}
            onChange={(e) => setBirthday(e.target.value)}
            aria-label="Birthday"
            placeholder={FIELD_PLACEHOLDERS.dateOfBirth}
          />
        </label>
        <Button
          variant="Primary"
          size="md"
          disabled={saving}
          onClick={() => void saveBirthday()}
        >
          {saving ? "Saving…" : "Save"}
        </Button>
      </div>
      {message ? (
        <p className="text-body-sm text-status-success">{message}</p>
      ) : null}
      {error ? (
        <p className="text-body-sm text-status-error" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}
