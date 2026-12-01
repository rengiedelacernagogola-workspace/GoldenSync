"use client";

/**
 * WHAT: Branded GoldenSync sign-in card (email + password + forgot on one screen).
 * HOW: Clerk useSignIn for password / Google / reset; falls back to hosted SignIn for MFA.
 * SCREEN: /sign-in only.
 * EDIT: Card colors, title, and “Develop by” copy below.
 * RISK: High — authentication; ask a developer before changing sign-in logic.
 */

import { isClerkAPIResponseError } from "@clerk/nextjs/errors";
import { SignIn } from "@clerk/nextjs";
import { useSignIn } from "@clerk/nextjs/legacy";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";

import { GoogleIcon } from "@/components/auth/google-icon";
import { BrandLogo } from "@/components/brand/brand-logo";
import { BrandWordmark } from "@/components/brand/brand-wordmark";
import { Button } from "@/components/core/button";
import { FormField } from "@/components/core/form-field";
import { appendixA } from "@/copy/appendix-a";
import { cn } from "@/lib/utils";

type Mode = "sign-in" | "forgot" | "mfa";

export function SignInCard() {
  const router = useRouter();
  const { isLoaded, signIn, setActive } = useSignIn();
  const [mode, setMode] = React.useState<Mode>("sign-in");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [code, setCode] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    if (!isLoaded || !signIn) return;
    setError(null);
    setBusy(true);
    try {
      const result = await signIn.create({
        identifier: email.trim(),
        password,
      });
      if (result.status === "complete" && result.createdSessionId) {
        await setActive({ session: result.createdSessionId });
        router.replace("/dashboard");
        return;
      }
      /* MFA / extra steps — use hosted Clerk SignIn for the rest. */
      setMode("mfa");
    } catch (err) {
      setError(
        isClerkAPIResponseError(err)
          ? err.errors[0]?.longMessage ||
              err.errors[0]?.message ||
              appendixA.auth.loginFailed
          : appendixA.auth.loginFailed,
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    if (!isLoaded) {
      setError("Sign-in is still loading. Try again in a moment.");
      return;
    }
    if (!signIn) {
      setError("Google sign-in is unavailable. Refresh the page and try again.");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const origin =
        typeof window !== "undefined" ? window.location.origin : "";
      /* Dedicated /sso-callback completes Clerk OAuth (not /sign-in). */
      await signIn.authenticateWithRedirect({
        strategy: "oauth_google",
        redirectUrl: `${origin}/sso-callback`,
        redirectUrlComplete: `${origin}/dashboard`,
      });
    } catch (err) {
      setError(
        isClerkAPIResponseError(err)
          ? err.errors[0]?.longMessage ||
              err.errors[0]?.message ||
              "Google sign-in failed. Check that Google is enabled in Clerk."
          : "Google sign-in failed. Try again.",
      );
      setBusy(false);
    }
  }

  async function handleForgotStart() {
    if (!isLoaded || !signIn) return;
    if (!email.trim()) {
      setError("Enter your email address first.");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await signIn.create({
        strategy: "reset_password_email_code",
        identifier: email.trim(),
      });
      setMode("forgot");
    } catch (err) {
      setError(
        isClerkAPIResponseError(err)
          ? err.errors[0]?.longMessage ||
              err.errors[0]?.message ||
              appendixA.auth.registerOrForgotSent
          : appendixA.auth.registerOrForgotSent,
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleForgotComplete(e: React.FormEvent) {
    e.preventDefault();
    if (!isLoaded || !signIn) return;
    setError(null);
    setBusy(true);
    try {
      const result = await signIn.attemptFirstFactor({
        strategy: "reset_password_email_code",
        code: code.trim(),
        password: newPassword,
      });
      if (result.status === "complete" && result.createdSessionId) {
        await setActive({ session: result.createdSessionId });
        router.replace("/dashboard");
        return;
      }
      setMode("sign-in");
      setPassword("");
      setError(appendixA.auth.resetSuccess);
    } catch (err) {
      setError(
        isClerkAPIResponseError(err)
          ? err.errors[0]?.longMessage ||
              err.errors[0]?.message ||
              appendixA.auth.resetInvalid
          : appendixA.auth.resetInvalid,
      );
    } finally {
      setBusy(false);
    }
  }

  if (mode === "mfa") {
    return (
      <SignIn
        forceRedirectUrl="/dashboard"
        appearance={{
          variables: {
            colorPrimary: "var(--accent-primary)",
            colorBackground: "transparent",
            colorForeground: "var(--text-primary)",
            colorMutedForeground: "var(--text-muted)",
            borderRadius: "0.5rem",
          },
          elements: {
            rootBox: "mx-auto w-full",
            card: "w-full border-0 bg-transparent shadow-none",
          },
        }}
      />
    );
  }

  return (
    <div
      data-slot="gs-sign-in-card"
      className={cn(
        "flex w-full flex-col gap-space-4 rounded-xl border border-border-default p-space-6 shadow-hover",
        /* Light green + gold mix for the login card */
        "bg-[color-mix(in_srgb,var(--brand-green-50)_55%,var(--brand-gold-50))]",
        "dark:bg-[color-mix(in_srgb,var(--brand-emerald-90)_85%,var(--brand-gold)_8%)]",
      )}
    >
      {/* Logo + title */}
      <div className="flex flex-col items-center gap-space-3 text-center">
        <div className="flex items-center gap-space-2">
          <BrandLogo size={40} className="size-10" priority />
          <BrandWordmark className="text-ui antialiased" />
        </div>
        <h1 className="text-balance text-[1.25rem] leading-7 font-bold text-text-primary sm:text-[1.5rem] sm:leading-8">
          Sign-in or Log-in to GoldenSync
        </h1>
      </div>

      {mode === "sign-in" ? (
        <form className="flex w-full flex-col gap-space-4" onSubmit={handleSignIn}>
          <Button
            type="button"
            variant="Secondary"
            size="md"
            className="w-full gap-space-2"
            disabled={busy || !isLoaded}
            onClick={() => void handleGoogle()}
          >
            <GoogleIcon className="size-5 shrink-0" />
            Continue with Google
          </Button>

          <div className="flex items-center gap-space-2">
            <span className="h-px flex-1 bg-border-default" aria-hidden />
            <span className="text-caption text-text-muted">or</span>
            <span className="h-px flex-1 bg-border-default" aria-hidden />
          </div>

          <FormField
            label="Email address"
            required
            inputProps={{
              type: "email",
              autoComplete: "email",
              value: email,
              onChange: (ev) => setEmail(ev.target.value),
              placeholder: "Enter your email address",
              disabled: busy,
            }}
          />

          <div className="flex w-full flex-col gap-space-1">
            <FormField
              label="Password"
              required
              inputProps={{
                type: "password",
                autoComplete: "current-password",
                value: password,
                onChange: (ev) => setPassword(ev.target.value),
                placeholder: "Enter your password",
                disabled: busy,
              }}
            />
            <div className="flex justify-end">
              <button
                type="button"
                className="text-ui font-medium text-accent-primary underline-offset-2 hover:underline"
                disabled={busy || !isLoaded}
                onClick={() => void handleForgotStart()}
              >
                Forgot password?
              </button>
            </div>
          </div>

          {error ? (
            <p className="text-ui text-status-error" role="alert">
              {error}
            </p>
          ) : null}

          <Button
            type="submit"
            variant="Primary"
            size="md"
            className="w-full"
            loading={busy}
            disabled={busy || !isLoaded}
          >
            Continue
          </Button>

          <p className="text-center text-ui text-text-secondary">
            Don&apos;t have an account?{" "}
            <Link
              href="/sign-up"
              className="font-medium text-accent-primary underline-offset-2 hover:underline"
            >
              Sign up
            </Link>
          </p>
        </form>
      ) : (
        <form
          className="flex w-full flex-col gap-space-4"
          onSubmit={handleForgotComplete}
        >
          <p className="text-body-sm text-text-secondary">
            Enter the code we sent to <strong>{email}</strong> and choose a new
            password.
          </p>
          <FormField
            label="Reset code"
            required
            inputProps={{
              value: code,
              onChange: (ev) => setCode(ev.target.value),
              placeholder: "Email code",
              disabled: busy,
              autoComplete: "one-time-code",
            }}
          />
          <FormField
            label="New password"
            required
            inputProps={{
              type: "password",
              value: newPassword,
              onChange: (ev) => setNewPassword(ev.target.value),
              placeholder: "New password",
              disabled: busy,
              autoComplete: "new-password",
            }}
          />
          {error ? (
            <p className="text-ui text-status-error" role="alert">
              {error}
            </p>
          ) : null}
          <Button
            type="submit"
            variant="Primary"
            size="md"
            className="w-full"
            loading={busy}
            disabled={busy || !isLoaded}
          >
            Reset password
          </Button>
          <Button
            type="button"
            variant="Ghost"
            size="md"
            className="w-full"
            disabled={busy}
            onClick={() => {
              setMode("sign-in");
              setError(null);
              setCode("");
              setNewPassword("");
            }}
          >
            Back to sign in
          </Button>
        </form>
      )}

      <p className="text-center text-caption text-text-muted">
        Develop by : GoldenSync
      </p>
    </div>
  );
}
