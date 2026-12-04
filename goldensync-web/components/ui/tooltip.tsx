"use client";

/**
 * WHAT: Floating red-tinted glass speech-bubble Tooltip powered by Base UI.
 * HOW: Wraps @base-ui/react/tooltip with a shared provider (mounted in app/layout.tsx) and FieldTooltip helper for inputs.
 * SCREEN: Compact dark red-tinted glass pill with coral-red outline (#f28b82), soft red text (#ff9e97), and a seamless matching pointer arrow.
 * EDIT: Change padding, border color (#f28b82), or text color (#ff9e97) in TooltipContent below.
 * KEEP: collisionPadding={12} so tooltips never clip off narrow phone screens, and z-[110] so they float above modals.
 * RISK: Low — visual helper only.
 */

import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip";
import * as React from "react";

import { cn } from "@/lib/utils";

function TooltipProvider({
  delay = 250,
  ...props
}: TooltipPrimitive.Provider.Props) {
  return (
    <TooltipPrimitive.Provider
      data-slot="tooltip-provider"
      delay={delay}
      {...props}
    />
  );
}

function Tooltip({ ...props }: TooltipPrimitive.Root.Props) {
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} />;
}

function TooltipTrigger({ ...props }: TooltipPrimitive.Trigger.Props) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />;
}

function TooltipContent({
  className,
  side = "top",
  sideOffset = 9,
  align = "center",
  alignOffset = 0,
  children,
  ...props
}: TooltipPrimitive.Popup.Props &
  Pick<
    TooltipPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset"
  >) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        collisionPadding={12}
        className="isolate z-[110]"
      >
        <TooltipPrimitive.Popup
          data-slot="tooltip-content"
          className={cn(
            "relative z-[110] inline-flex w-fit max-w-[min(240px,calc(100vw-1.5rem))] origin-(--transform-origin) items-center justify-center",
            "rounded-[12px] border border-[#f28b82] bg-[rgba(48,30,32,0.78)] px-[11px] py-[5px] backdrop-blur-md",
            "text-center text-[12px] font-medium leading-snug tracking-[-0.01em] text-[#ff9e97]",
            "shadow-[0_8px_20px_rgba(0,0,0,0.36)]",
            "transition-[transform,opacity] duration-150 ease-out motion-reduce:transition-none",
            "data-[starting-style]:scale-95 data-[starting-style]:opacity-0",
            "data-[ending-style]:scale-95 data-[ending-style]:opacity-0",
            className,
          )}
          {...props}
        >
          {children}
          {/* WHAT: Seamless outlined speech-bubble arrow matching the glass fill and #f28b82 border. RISK: Low. */}
          <TooltipPrimitive.Arrow
            className={cn(
              "z-[110] size-[9px] rotate-45 bg-[rgba(48,30,32,0.92)]",
              "data-[side=top]:-bottom-[5px] data-[side=top]:border-r data-[side=top]:border-b data-[side=top]:border-[#f28b82]",
              "data-[side=bottom]:-top-[5px] data-[side=bottom]:border-t data-[side=bottom]:border-l data-[side=bottom]:border-[#f28b82]",
              "data-[side=left]:-right-[5px] data-[side=left]:border-t data-[side=left]:border-r data-[side=left]:border-[#f28b82]",
              "data-[side=right]:-left-[5px] data-[side=right]:border-b data-[side=right]:border-l data-[side=right]:border-[#f28b82]",
            )}
          />
        </TooltipPrimitive.Popup>
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  );
}

/**
 * WHAT: Turns a short field label into a clear prompt starting with "Please enter a ...".
 * HOW: Keeps full sentences or prompts that already start with an action word unchanged; otherwise prefixes "Please enter a " (or "an " before vowels).
 * RISK: Low — display text helper only.
 */
function formatFieldTip(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (
    /^(please|enter|type|search|select|choose|pick|add|edit|optional|must|invalid|required)\b/i.test(
      trimmed,
    ) ||
    /\b(is required|must be|cannot be)\b/i.test(trimmed)
  ) {
    return trimmed;
  }
  const lowerFirst = trimmed.charAt(0).toLowerCase() + trimmed.slice(1);
  const article = /^[aeiou]/i.test(lowerFirst) ? "an" : "a";
  return `Please enter ${article} ${lowerFirst}`;
}

/**
 * WHAT: Wraps any input/textarea/select shell in a compact red-tinted glass tooltip when `tip` is present.
 * HOW: Opens immediately when the user clicks or focuses the field, and fades out as soon as they start typing or leave the field.
 * SCREEN: Instant small readable speech-bubble tooltip ("Please enter a ...") on click/focus; fades away smoothly once typing starts.
 * RISK: Low — visual helper only; never blocks native input typing or focus.
 */
function FieldTooltip({
  tip,
  side = "top",
  className,
  children,
}: {
  tip?: string | null;
  side?: TooltipPrimitive.Positioner.Props["side"];
  className?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  const text = tip ? formatFieldTip(tip) : "";
  if (!text) return <>{children}</>;

  return (
    <Tooltip open={open} onOpenChange={setOpen}>
      <TooltipTrigger
        delay={0}
        render={
          <div
            className={cn("w-full min-w-0", className)}
            onPointerDown={() => setOpen(true)}
            onFocus={() => setOpen(true)}
            onBlur={() => setOpen(false)}
            onInput={() => setOpen(false)}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent side={side}>{text}</TooltipContent>
    </Tooltip>
  );
}

export {
  FieldTooltip,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
};
