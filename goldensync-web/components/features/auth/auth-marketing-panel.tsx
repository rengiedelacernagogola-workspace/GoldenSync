/**
 * Auth marketing panel — brand + short capability highlights (sign-in).
 */

// WHAT: Icons for the feature bullet list. EDIT: Change icons or add items in FEATURES. RISK: Low
import {
  BookOpen,
  CalendarCheck,
  Calculator,
  StickyNote,
} from "lucide-react";

import { BrandLogo } from "@/components/brand/brand-logo";
import { BrandWordmark } from "@/components/brand/brand-wordmark";

// WHAT: Marketing bullets shown on sign-in. EDIT: text strings only for copy changes. RISK: Low
const FEATURES = [
  {
    icon: BookOpen,
    text: "Turn a syllabus into a clear course overview",
  },
  {
    icon: CalendarCheck,
    text: "Plan weeks and tick what’s done",
  },
  {
    icon: StickyNote,
    text: "Pin notes that matter; archive what you’re done with",
  },
  {
    icon: Calculator,
    text: "Track grades without the spreadsheet chaos",
  },
] as const;

/** Full-width marketing block above the sign-in form. */
// WHAT: Full-width marketing on sign-in. SCREEN: Headline, subtitle, four feature rows with icons. RISK: Low
export function AuthMarketingPanel() {
  return (
    <section
      data-slot="gs-auth-marketing"
      className="relative flex w-full min-w-0 flex-col overflow-hidden bg-sidebar text-sidebar-foreground px-space-4 py-space-6 sm:px-space-8 sm:py-space-8 lg:px-space-12 lg:py-space-12"
    >
      {/* WHAT: Emerald brand panel + gold accent glow. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_10%,color-mix(in_oklab,var(--brand-gold)_22%,transparent),transparent_55%),radial-gradient(ellipse_at_80%_90%,color-mix(in_oklab,var(--brand-green)_16%,transparent),transparent_50%)]"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-col gap-space-4 sm:gap-space-8">
        <div className="flex items-center gap-space-2">
          <BrandLogo size={36} className="size-9" priority />
          <BrandWordmark
            as="p"
            className="text-overline uppercase tracking-[0.14em]"
          />
        </div>

        <div className="flex flex-col gap-space-2 sm:gap-space-4">
          <h1 className="text-balance text-[1.75rem] leading-9 font-bold text-sidebar-foreground sm:text-[2rem] sm:leading-10">
            Stay in sync with every course.
          </h1>
          <p className="max-w-xl text-pretty text-base leading-6 text-sidebar-foreground/80">
            GoldenSync keeps your syllabus, plan, notes, and grades in one
            place.
          </p>
        </div>

        <ul
          className="flex flex-col gap-space-2 sm:gap-space-4"
          aria-label="What you can do"
        >
          {FEATURES.map(({ icon: Icon, text }) => (
            <li key={text} className="flex min-w-0 items-start gap-space-2 sm:gap-space-3">
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border border-sidebar-border bg-sidebar-accent text-brand-gold sm:size-9">
                <Icon className="size-4 sm:size-5" aria-hidden />
              </span>
              <span className="min-w-0 pt-0.5 text-base text-sidebar-foreground sm:pt-1.5">
                {text}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
