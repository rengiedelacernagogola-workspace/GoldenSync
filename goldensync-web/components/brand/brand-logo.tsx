/**
 * WHAT: Official GoldenSync mark (yin-yang sync photo).
 * HOW: Serves /brand/goldensync-logo.png inside a 1:1 AspectRatio wrapper so it never stretches.
 * SCREEN: Sidebar, auth marketing, favicon twin in app/icon.png.
 * EDIT: Pass size (pixels) or className to resize or round the logo.
 * KEEP: ratio={1 / 1} so the circular mark stays perfectly square.
 * RISK: Low
 */

import Image from "next/image";

import { AspectRatio } from "@/components/ui/aspect-ratio";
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
    /* WHAT: 1:1 square container so the brand mark never distorts. RISK: Low. */
    <div
      className={cn("shrink-0 overflow-hidden rounded-full", className)}
      style={{ width: size, height: size }}
    >
      <AspectRatio ratio={1 / 1}>
        <Image
          src="/brand/goldensync-logo.png"
          alt="GoldenSync"
          width={size}
          height={size}
          priority={priority}
          className="size-full object-cover"
        />
      </AspectRatio>
    </div>
  );
}
