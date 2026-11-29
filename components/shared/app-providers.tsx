"use client";

import * as React from "react";
import { MotionConfig } from "framer-motion";
import { CommandPalette } from "./command-palette";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <svg
        aria-hidden="true"
        data-noise-overlay="true"
        className="pointer-events-none fixed inset-0 z-30 h-full w-full opacity-[0.035]"
      >
        <filter id="learnova-noise">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.8"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#learnova-noise)" />
      </svg>
      {children}
      <CommandPalette />
    </MotionConfig>
  );
}
