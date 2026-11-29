/**
 * WHAT: Official GoldenSync mark (yin-yang sync photo).
 * HOW: Serves /brand/goldensync-logo.png; size via className.
 * SCREEN: Sidebar, auth marketing, favicon twin in app/icon.png.
 * RISK: Low
 */

import Image from "next/image";

import { cn } from "@/lib/utils";

export type BrandLogoProps = {
  className?: string;
  /** Pixel size for next/image width/height (square). Default 32. */
  size?: number;
  priority?: boolean;
};

/** System logo image for brand title rows. */
export function BrandLogo({
  className,
  size = 32,
  priority = false,
}: BrandLogoProps) {
  return (
    <Image
      src="/brand/goldensync-logo.png"
      alt="GoldenSync"
      width={size}
      height={size}
      priority={priority}
      className={cn("shrink-0 rounded-full object-cover", className)}
    />
  );
}
