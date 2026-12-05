"use client";

// WHAT: Sun/Moon button that toggles light vs dark page background.
// SCREEN: TopBar utilities row (same cluster as notifications).
// HOW: Toggles html class + localStorage through @/lib/theme helpers.
// KEEP: Uses core Button IconOnly — do not re-style as raw button.
// EDIT: Icons only; background tokens in globals.css; floating cards stay glass-invariant.
// RISK: Low

/**
 * ThemeToggle — IconOnly light/dark background switcher for TopBar.
 */

import { Moon, Sun } from "lucide-react";
import * as React from "react";

import { Button } from "@/components/core/button";
import {
  applyTheme,
  getStoredTheme,
  toggleTheme,
  type ThemeMode,
} from "@/lib/theme";
import { cn } from "@/lib/utils";

export interface ThemeToggleProps {
  className?: string;
}

/** Toggle html.dark; persists to localStorage. */
export function ThemeToggle({ className }: ThemeToggleProps) {
  const [mode, setMode] = React.useState<ThemeMode>("dark");

  React.useEffect(() => {
    const stored = getStoredTheme();
    applyTheme(stored);
    const handle = window.setTimeout(() => setMode(stored), 0);
    return () => window.clearTimeout(handle);
  }, []);

  return (
    <Button
      variant="IconOnly"
      size="md"
      aria-label={
        mode === "dark" ? "Switch to light mode" : "Switch to dark mode"
      }
      title={mode === "dark" ? "Light mode" : "Dark mode"}
      className={cn("gs-float-btn", className)}
      onClick={() => setMode(toggleTheme())}
    >
      {mode === "dark" ? (
        <Sun className="size-6" strokeWidth={2} aria-hidden />
      ) : (
        <Moon className="size-6" strokeWidth={2} aria-hidden />
      )}
    </Button>
  );
}
