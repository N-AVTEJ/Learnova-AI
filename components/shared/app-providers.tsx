"use client";

import * as React from "react";
import { MotionConfig } from "framer-motion";
import { CommandPalette } from "./command-palette";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30 bg-noise-overlay opacity-[0.028]"
      />
      {children}
      <CommandPalette />
    </MotionConfig>
  );
}
