"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Cpu } from "lucide-react";
import { SNAPPY_SPRING } from "@/lib/motion";

interface CoreConcept {
  label: string;
  mastery: number;
  state: string;
  accent: string;
}

const CORE_CONCEPTS: CoreConcept[] = [
  { label: "Arrays & Big-O", mastery: 94, state: "Mastered", accent: "#2EC492" },
  { label: "Recursion", mastery: 88, state: "Mastered", accent: "#2EC492" },
  { label: "Graph Traversal", mastery: 62, state: "Improving", accent: "#5B9CF6" },
  { label: "Dynamic Prog.", mastery: 91, state: "Mastered", accent: "#2EC492" },
];

interface InteractiveNeuralCoreProps {
  onWarpPulse?: () => void;
}

export function InteractiveNeuralCore({ onWarpPulse }: InteractiveNeuralCoreProps) {
  const [pulseCount, setPulseCount] = useState(0);
  const [shockwaves, setShockwaves] = useState<number[]>([]);

  const active = CORE_CONCEPTS[pulseCount % CORE_CONCEPTS.length];

  function handleActivate() {
    const nextId = Date.now() + Math.random();
    setPulseCount((c) => c + 1);
    setShockwaves((prev) => [...prev.slice(-2), nextId]);
    window.setTimeout(() => {
      setShockwaves((prev) => prev.filter((id) => id !== nextId));
    }, 800);
    onWarpPulse?.();
  }

  return (
    <div className="instrument-panel flex flex-wrap items-center justify-between gap-4 rounded-xl px-4 py-3.5">
      <div className="flex items-center gap-4">
        <motion.button
          type="button"
          data-interactive-orb="true"
          onClick={handleActivate}
          whileHover={{ scale: 1.07 }}
          whileTap={{ scale: 0.91 }}
          transition={SNAPPY_SPRING}
          aria-label={`Interactive concept core: ${active.label} ${active.mastery}%. Click to pulse warp and cycle telemetry.`}
          className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-border-strong bg-background/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
          style={{ perspective: "600px" }}
        >
          {/* Expanding click shockwaves */}
          <AnimatePresence>
            {shockwaves.map((id) => (
              <motion.span
                key={id}
                aria-hidden="true"
                initial={{ scale: 0.7, opacity: 0.85 }}
                animate={{ scale: 2.35, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute inset-0 rounded-full border-2 border-accent-primary"
              />
            ))}
          </AnimatePresence>

          {/* Outer tilted orbital ring */}
          <motion.span
            aria-hidden="true"
            animate={{ rotate: 360 }}
            transition={{ duration: 9, repeat: Infinity, ease: "linear" }}
            className="pointer-events-none absolute inset-1 rounded-full border border-dashed border-accent-secondary/55"
          />

          {/* Counter-rotating inner orbital ring */}
          <motion.span
            aria-hidden="true"
            animate={{ rotate: -360 }}
            transition={{ duration: 6.5, repeat: Infinity, ease: "linear" }}
            className="pointer-events-none absolute inset-2.5 rounded-full border border-accent-primary/60"
          />

          {/* Glowing core */}
          <motion.span
            key={pulseCount}
            initial={{ scale: 1.25 }}
            animate={{ scale: [1, 1.08, 1] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
            className="relative flex h-7 w-7 items-center justify-center rounded-full shadow-[0_0_22px_rgba(46,196,146,0.45)]"
            style={{
              background: `radial-gradient(circle at 35% 35%, #eceff4, ${active.accent} 65%, #0b0d10 100%)`,
            }}
          >
            <Cpu className="h-3.5 w-3.5 text-background" strokeWidth={2.2} />
          </motion.span>
        </motion.button>

        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] text-accent-primary">
              Interactive Core
            </span>
            <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
              #{pulseCount}
            </span>
          </div>
          <AnimatePresence mode="wait">
            <motion.div
              key={`${active.label}-${pulseCount}`}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.16 }}
              className="flex flex-wrap items-center gap-2"
            >
              <span className="text-body font-medium text-foreground">
                {active.label}
              </span>
              <span
                className="font-mono text-caption font-semibold tabular-nums"
                style={{ color: active.accent }}
              >
                {active.mastery}% · {active.state}
              </span>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <button
        type="button"
        onClick={handleActivate}
        className="rounded-md border border-border-strong bg-surface-elevated px-3 py-1.5 font-mono text-[11px] text-foreground transition-colors hover:border-accent-primary/50 hover:text-accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
      >
        Click orb to warp
      </button>
    </div>
  );
}
