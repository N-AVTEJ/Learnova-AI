"use client";

import * as React from "react";
import { MotionConfig } from "framer-motion";
import { CommandPalette } from "./command-palette";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      {children}
      <CommandPalette />
    </MotionConfig>
  );
}
