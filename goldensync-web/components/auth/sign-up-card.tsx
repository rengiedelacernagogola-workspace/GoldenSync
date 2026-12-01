"use client";

/**
 * WHAT: Branded GoldenSync sign-up card (Google + email/password).
 * HOW: Clerk useSignUp; falls back to hosted SignUp when extra fields/steps needed.
 * SCREEN: /sign-up only.
 * EDIT: Card colors, title, and “Develop by” copy below.
 * RISK: High — registration; ask a developer before changing sign-up logic.
 */

import { isClerkAPIResponseError } from "@clerk/nextjs/errors";
import { SignUp } from "@clerk/nextjs";
import { useSignUp } from "@clerk/nextjs/legacy";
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

type Mode = "sign-up" | "verify" | "hosted";

export function SignUpCard() {
  const router = useRouter();
  const { isLoaded, signUp, setActive } = useSignUp();
  const [mode, setMode] = React.useState<Mode>("sign-up");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [code, setCode] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    if (!isLoaded || !signUp) return;
    setError(null);
    setBusy(true);
    try {
      const result = await signUp.create({
        emailAddress: email.trim(),
        password,
      });
      if (result.status === "complete" && result.createdSessionId) {
        await setActive({ session: result.createdSessionId });
        router.replace("/dashboard");
        return;
      }
      /* Email verification required. */
      if (result.status === "missing_requirements") {
        const needsEmailCode =
          result.unverifiedFields.includes("email_address") ||
          result.missingFields.includes("email_address");
        if (needsEmailCode || result.verifications.emailAddress?.status !== "verified") {
          await signUp.prepareEmailAddressVerification({
            strategy: "email_code",
          });
          setMode("verify");
          return;
        }
        /* First/last name or other Clerk Dashboard requirements — hosted UI. */
        setMode("hosted");
        return;
      }
      setMode("hosted");
    } catch (err) {
      setError(
        isClerkAPIResponseError(err)
          ? err.errors[0]?.longMessage ||
              err.errors[0]?.message ||
              appendixA.auth.registerInvalid
          : appendixA.auth.registerInvalid,
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    if (!isLoaded || !signUp) return;
    setError(null);
    setBusy(true);
    try {
      const result = await signUp.attemptEmailAddressVerification({
        code: code.trim(),
      });
      if (result.status === "complete" && result.createdSessionId) {
        await setActive({ session: result.createdSessionId });
        router.replace("/dashboard");
        return;
      }
      if (result.status === "missing_requirements") {
        setMode("hosted");
        return;
      }
      setError(appendixA.auth.verifyInvalid);
    } catch (err) {
      setError(
        isClerkAPIResponseError(err)
          ? err.errors[0]?.longMessage ||
              err.errors[0]?.message ||
              appendixA.auth.verifyInvalid
          : appendixA.auth.verifyInvalid,
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    if (!isLoaded) {
      setError("Sign-up is still loading. Try again in a moment.");
      return;
    }
    if (!signUp) {
      setError("Google sign-up is unavailable. Refresh the page and try again.");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const origin =
        typeof window !== "undefined" ? window.location.origin : "";
      await signUp.authenticateWithRedirect({
        strategy: "oauth_google",
        redirectUrl: `${origin}/sso-callback`,
        redirectUrlComplete: `${origin}/dashboard`,
      });
    } catch (err) {
      setError(
        isClerkAPIResponseError(err)
          ? err.errors[0]?.longMessage ||
              err.errors[0]?.message ||
              "Google sign-up failed. Check that Google is enabled in Clerk."
          : "Google sign-up failed. Try again.",
      );
      setBusy(false);
    }
  }

  if (mode === "hosted") {
    return (
      <SignUp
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
      data-slot="gs-sign-up-card"
      className={cn(
        "flex w-full flex-col gap-space-4 rounded-xl border border-border-default p-space-6 shadow-hover",
        /* Light green + gold mix — matches sign-in card */
        "bg-[color-mix(in_srgb,var(--brand-green-50)_55%,var(--brand-gold-50))]",
        "dark:bg-[color-mix(in_srgb,var(--brand-emerald-90)_85%,var(--brand-gold)_8%)]",
      )}
    >
      <div className="flex flex-col items-center gap-space-3 text-center">
        <div className="flex items-center gap-space-2">
          <BrandLogo size={40} className="size-10" priority />
          <BrandWordmark className="text-ui antialiased" />
        </div>
        <h1 className="text-balance text-[1.25rem] leading-7 font-bold text-text-primary sm:text-[1.5rem] sm:leading-8">
          Sign-up to GoldenSync
        </h1>
      </div>

      {mode === "sign-up" ? (
        <form className="flex w-full flex-col gap-space-4" onSubmit={handleSignUp}>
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

          <FormField
            label="Password"
            required
            inputProps={{
              type: "password",
              autoComplete: "new-password",
              value: password,
              onChange: (ev) => setPassword(ev.target.value),
              placeholder: "Create a password",
              disabled: busy,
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
            Continue
          </Button>

          <p className="text-center text-ui text-text-secondary">
            Already have an account?{" "}
            <Link
              href="/sign-in"
              className="font-medium text-accent-primary underline-offset-2 hover:underline"
            >
              Sign in
            </Link>
          </p>
        </form>
      ) : (
        <form
          className="flex w-full flex-col gap-space-4"
          onSubmit={handleVerify}
        >
          <p className="text-body-sm text-text-secondary">
            Enter the verification code we sent to <strong>{email}</strong>.
          </p>
          <FormField
            label="Verification code"
            required
            inputProps={{
              value: code,
              onChange: (ev) => setCode(ev.target.value),
              placeholder: "Email code",
              disabled: busy,
              autoComplete: "one-time-code",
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
            Verify email
          </Button>
          <Button
            type="button"
            variant="Ghost"
            size="md"
            className="w-full"
            disabled={busy}
            onClick={() => {
              setMode("sign-up");
              setError(null);
              setCode("");
            }}
          >
            Back to sign up
          </Button>
        </form>
      )}

      <p className="text-center text-caption text-text-muted">
        Develop by : GoldenSync
      </p>
    </div>
  );
}
