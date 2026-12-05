// WHAT: Pull in sign-in (Clerk), fonts, types, and global styles for every page. RISK: High — login wiring; ask a developer before changing Clerk. KEEP: import paths.
import { ClerkProvider } from "@clerk/nextjs";
import { shadcn } from "@clerk/ui/themes";
import type { Metadata, Viewport } from "next";
import { Roboto, Roboto_Mono } from "next/font/google";
import Script from "next/script";
import { Suspense, type ReactNode } from "react";

import { SoftLockGate } from "@/components/auth/soft-lock-gate";
import { ProtoFab } from "@/components/dev/proto-fab";
import { PwaBootstrap } from "@/components/pwa/pwa-bootstrap";
import { Toaster } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";

import "./globals.css";

/**
 * WHAT: Outer wrapper for every page — fonts, login provider, light/dark boot, and a tiny Proto button.
 * HOW: Loads Inter + Roboto Mono, runs a tiny script so theme matches saved choice before paint, wraps children in ClerkProvider (login), then ProtoFab.
 * SCREEN: Invisible frame around the app; ProtoFab may show a small floating control on /dev only.
 * EDIT: `metadata.title` / description for browser tab text. Fonts via Inter / Roboto_Mono options.
 * KEEP: ClerkProvider, next/script theme boot, and `suppressHydrationWarning` on <html> — needed for login + theme.
 * RISK: High — breaking ClerkProvider or the theme script can break sign-in or flash the wrong theme.
 */

// WHAT: Main UI and heading font (Roboto: 400 body, 500 buttons/labels, 700 headings). HOW: next/font loads only these 3 weights with font-display: swap and sets --font-sans on <html>. EDIT: Swap font here for a new look. RISK: Low
const roboto = Roboto({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
  fallback: ["system-ui", "sans-serif"],
});

// WHAT: Monospace font for codes/numbers. HOW: Sets --font-mono with font-display: swap. EDIT: Change only if design asks. RISK: Low
const robotoMono = Roboto_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
});

// WHAT: Browser tab title, description, favicon, and PWA install metadata. RISK: Low
export const metadata: Metadata = {
  title: "GoldenSync",
  description: "Personal semester, subject, and grade tracker",
  applicationName: "GoldenSync",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "GoldenSync",
  },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/favicon.png", type: "image/png", sizes: "48x48" },
      { url: "/icons/icon-192.png", type: "image/png", sizes: "192x192" },
      { url: "/icons/icon-512.png", type: "image/png", sizes: "512x512" },
    ],
    shortcut: "/favicon.ico",
    apple: [{ url: "/apple-icon.png", type: "image/png", sizes: "180x180" }],
  },
};

// WHAT: Mobile scaling + PWA theme color (brand emerald). RISK: Medium
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#003300" },
    { media: "(prefers-color-scheme: light)", color: "#003300" },
  ],
};

// WHAT: Tiny script that runs before paint to pick light vs dark theme. HOW: Reads gs-theme from localStorage and adds/removes class "dark" on <html>. RISK: Medium — wrong script causes flash or wrong theme.
const themeBootScript = `(function(){try{var t=localStorage.getItem("gs-theme");var d=document.documentElement;if(t==="light")d.classList.remove("dark");else d.classList.add("dark");}catch(e){document.documentElement.classList.add("dark");}})();`;

// WHAT: RootLayout wraps every page in the app (Next.js "root layout"). SCREEN: Outer HTML shell only; page content goes in {children}. RISK: High — structure affects whole app.
export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${roboto.variable} ${robotoMono.variable} dark h-full antialiased`}
    >
      {/* WHAT: Full-page background and column layout. HOW: overflow-x-clip stops horizontal scroll without breaking sticky elements. EDIT: bg-ambient / spacing classes change look. RISK: Low */}
      <body className="bg-ambient flex min-h-dvh w-full min-w-0 flex-col overflow-x-clip">
        {/* WHAT: Keyboard Skip-to-content link (visible on focus) jumping directly to #main-content. RISK: Low */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[200] focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-[14px] focus:border focus:border-brand-gold focus:bg-bg-elevated focus:px-4 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
        >
          Skip to main content
        </a>
        {/* WHAT: Theme before hydration via next/script (avoids React 19 raw <script> warning). RISK: Medium */}
        <Script
          id="gs-theme-boot"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: themeBootScript }}
        />
        {/* WHAT: ClerkProvider gives sign-in state to all child pages. HOW: appearance.theme matches shadcn UI. RISK: High — auth. */}
        <ClerkProvider appearance={{ theme: shadcn }}>
          {/* WHAT: Soft-lock gate — redirects app pages and hard-signs out after grace. RISK: High */}
          <Suspense fallback={null}>
            <SoftLockGate />
          </Suspense>
          {/* WHAT: Shared Base UI TooltipProvider so every input tooltip across all screens coordinates cleanly. RISK: Low */}
          <TooltipProvider delay={250}>{children}</TooltipProvider>
          {/* WHAT: Global floating glass toast stack for major save/create/delete feedback across devices. RISK: Low */}
          <Toaster />
          {/* WHAT: Persist storage after login + optional Install chip. RISK: Low */}
          <PwaBootstrap />
          {/* WHAT: Developer-only floating button (prototype tools). SCREEN: Small FAB when enabled. */}
          <ProtoFab />
        </ClerkProvider>
      </body>
    </html>
  );
}
