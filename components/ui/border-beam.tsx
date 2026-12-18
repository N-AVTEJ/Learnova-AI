"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { motion, useInView, useReducedMotion, type Transition } from "framer-motion";

import { cn } from "@/lib/utils";

interface BorderBeamProps {
  size?: number;
  duration?: number;
  delay?: number;
  colorFrom?: string;
  colorTo?: string;
  transition?: Transition;
  className?: string;
  reverse?: boolean;
  initialOffset?: number;
  borderWidth?: number;
}

export const BorderBeam = ({
  className,
  size = 50,
  delay = 0.2,
  duration = 6,
  colorFrom = "var(--accent-primary)",
  colorTo = "var(--accent-secondary)",
  transition,
  reverse = false,
  initialOffset = 0,
  borderWidth = 1,
}: BorderBeamProps) => {
  const [mounted, setMounted] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: true, amount: 0.4 });
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = mounted && isInView && !prefersReducedMotion;

  useEffect(() => setMounted(true), []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={cn("border-beam-frame pointer-events-none absolute inset-0 rounded-[inherit]", className)}
      style={{ "--border-beam-width": `${borderWidth}px` } as CSSProperties}
    >
      <motion.div
        className="border-beam-light absolute left-0 top-0 aspect-square"
        style={
          {
            width: size,
            offsetPath: `rect(0 auto auto 0 round ${size}px)`,
            background: `linear-gradient(90deg, transparent, ${colorFrom} 28%, ${colorTo} 72%, transparent)`,
          } as React.CSSProperties
        }
        initial={{ offsetDistance: `${initialOffset}%`, opacity: 0 }}
        animate={shouldAnimate ? {
          offsetDistance: reverse
            ? [`${100 - initialOffset}%`, `${-initialOffset}%`]
            : [`${initialOffset}%`, `${100 + initialOffset}%`],
          opacity: 0.9,
        } : { offsetDistance: `${initialOffset}%`, opacity: 0 }}
        transition={shouldAnimate ? {
          repeat: Infinity,
          ease: "linear",
          duration,
          delay,
          ...transition,
        } : { duration: 0 }}
      />
    </div>
  );
};
