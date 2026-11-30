"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { GENTLE_EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface ProgressBarProps {
  value: number;
  max?: number;
  className?: string;
  showLabel?: boolean;
}

export function ProgressBar({
  value,
  max = 100,
  className,
  showLabel = false,
}: ProgressBarProps) {
  const [mounted, setMounted] = React.useState(false);
  const prefersReducedMotion = useReducedMotion();
  React.useEffect(() => {
    setMounted(true);
  }, []);

  const clamped = Math.min(100, Math.max(0, (value / max) * 100));

  return (
    <div className={cn("w-full space-y-2", className)}>
      {showLabel ? (
        <div className="flex items-center justify-between text-caption text-muted-foreground">
          <span>Progress</span>
          <span className="font-mono text-foreground font-medium tabular-nums">
            {Math.round(clamped)}%
          </span>
        </div>
      ) : null}
      <div
        role="progressbar"
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
        className="relative h-2 w-full overflow-hidden rounded-full bg-surface-elevated border border-border"
      >
        <motion.div
          initial={mounted && !prefersReducedMotion ? { width: 0 } : false}
          animate={{ width: `${clamped}%` }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.55, ease: GENTLE_EASE }
          }
          className="relative h-full rounded-full bg-brand-gradient shadow-[0_0_12px_rgba(124,58,237,0.45)]"
        >
          <span
            aria-hidden="true"
            className="absolute inset-y-0 right-0 w-2 rounded-full bg-white/40 blur-[1px]"
          />
        </motion.div>
      </div>
    </div>
  );
}

export interface ProgressRingProps {
  value: number;
  size?: number;
  strokeWidth?: number;
  className?: string;
  label?: string;
}

export function ProgressRing({
  value,
  size = 80,
  strokeWidth = 6,
  className,
  label,
}: ProgressRingProps) {
  const [mounted, setMounted] = React.useState(false);
  const prefersReducedMotion = useReducedMotion();
  React.useEffect(() => {
    setMounted(true);
  }, []);

  const clamped = Math.min(100, Math.max(0, value));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const gradientId = React.useId();

  return (
    <div
      className={cn("relative inline-flex items-center justify-center", className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--accent-violet)" />
            <stop offset="100%" stopColor="var(--accent-blue)" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="rgba(255, 255, 255, 0.08)"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke={`url(#${gradientId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={
            mounted && !prefersReducedMotion
              ? { strokeDashoffset: circumference }
              : false
          }
          animate={{ strokeDashoffset: offset }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.65, ease: GENTLE_EASE }
          }
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-body font-semibold text-foreground tabular-nums">
          {Math.round(clamped)}%
        </span>
        {label ? (
          <span className="text-[10px] leading-none text-muted-foreground mt-0.5">
            {label}
          </span>
        ) : null}
      </div>
    </div>
  );
}
