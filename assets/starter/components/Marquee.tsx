"use client";

import type { ReactNode } from "react";

interface MarqueeProps {
  /** Content rendered inside one copy of the track. */
  children: ReactNode;
  /** Seconds for one full pass. Longer = slower. */
  duration?: number;
  reverse?: boolean;
  className?: string;
}

/**
 * Edge-to-edge kinetic strip. The track is duplicated so the loop is seamless;
 * the second copy is hidden from assistive tech.
 *
 * Hovering pauses the strip, which makes the oversized type readable without
 * needing a separate static heading.
 */
export function Marquee({ children, duration = 46, reverse = false, className = "" }: MarqueeProps) {
  return (
    <div
      className={`marquee ${reverse ? "marquee--reverse" : ""} ${className}`}
      style={{ ["--marquee-duration" as string]: `${duration}s` }}
      aria-hidden="true"
    >
      <div className="marquee__track">{children}</div>
      <div className="marquee__track">{children}</div>
    </div>
  );
}
