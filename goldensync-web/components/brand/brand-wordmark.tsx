/**
 * WHAT: Product title “Golden” + “Sync” in brand colors.
 * HOW: Golden #B8860B, Sync #00674F via CSS vars — brand titles only.
 * SCREEN: Sidebar, auth overline, privacy/terms headers.
 * RISK: Low
 */

import { cn } from "@/lib/utils";

export type BrandWordmarkProps = {
  className?: string;
  as?: "span" | "p";
};

/** Dual-color GoldenSync wordmark for brand title surfaces. */
export function BrandWordmark({
  className,
  as: Tag = "span",
}: BrandWordmarkProps) {
  return (
    <Tag
      aria-label="GoldenSync"
      className={cn("inline-flex items-baseline font-semibold", className)}
    >
      <span className="text-brand-golden">Golden</span>
      <span className="text-brand-sync">Sync</span>
    </Tag>
  );
}
