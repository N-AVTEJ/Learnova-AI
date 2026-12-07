"use client";

import * as React from "react";
import { MotionConfig } from "framer-motion";
import { CommandPalette } from "./command-palette";
import { ScrollProgress } from "./scroll-progress";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <ScrollProgress />
      {children}
      <CommandPalette />
    </MotionConfig>
  );
}
