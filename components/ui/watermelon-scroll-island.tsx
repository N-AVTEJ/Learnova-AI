"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, useScroll } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { SNAPPY_SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface ScrollIslandSection {
  id: string;
  label: string;
}

interface WatermelonScrollIslandProps {
  sections: ScrollIslandSection[];
  className?: string;
}

/** Adapted from Watermelon UI ScrollIsland into a floating blue-white glass navigator. */
export function WatermelonScrollIsland({
  sections,
  className,
}: WatermelonScrollIslandProps) {
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const [percent, setPercent] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [activeId, setActiveId] = useState(sections[0]?.id ?? "");

  useEffect(() => {
    const unsub = scrollYProgress.on("change", (v) => {
      setPercent(Math.round(Math.min(100, Math.max(0, v * 100))));
    });
    return () => unsub();
  }, [scrollYProgress]);

  useEffect(() => {
    if (sections.length === 0) return;

    const handleScroll = () => {
      const marker = window.scrollY + window.innerHeight * 0.35;
      let current = sections[0].id;
      for (const s of sections) {
        const el = document.getElementById(s.id);
        if (el && el.offsetTop <= marker) {
          current = s.id;
        }
      }
      setActiveId(current);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [sections]);

  const activeLabel =
    sections.find((s) => s.id === activeId)?.label ?? sections[0]?.label ?? "Overview";

  function jumpTo(id: string) {
    setIsOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
      setActiveId(id);
    }
  }

  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-5 z-40 flex justify-center px-4",
        className
      )}
    >
      <div className="pointer-events-auto relative w-full max-w-[300px]">
        <AnimatePresence>
          {isOpen ? (
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: 8, scale: 0.97 }}
              transition={prefersReducedMotion ? { duration: 0 } : SNAPPY_SPRING}
              className="glass-panel mb-2 overflow-hidden rounded-2xl p-1.5"
            >
              {sections.map((section) => {
                const selected = section.id === activeId;
                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => jumpTo(section.id)}
                    className={cn(
                      "flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-caption font-medium transition-colors",
                      selected
                        ? "bg-accent-primary/12 text-accent-primary"
                        : "text-foreground/85 hover:bg-surface-elevated hover:text-foreground"
                    )}
                  >
                    <span className="truncate">{section.label}</span>
                    {selected ? (
                      <span className="text-[11px] font-medium text-accent-primary">
                        Active
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </motion.div>
          ) : null}
        </AnimatePresence>

        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-label="Toggle section index"
          className="glass-panel flex w-full items-center justify-between gap-3 rounded-full px-3.5 py-2 text-caption text-foreground transition-transform active:scale-[0.98]"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <span
              aria-hidden="true"
              className="relative h-6 w-6 shrink-0 rounded-full p-[2.5px]"
              style={{
                background: `conic-gradient(var(--accent-primary) ${percent}%, rgba(29, 78, 216, 0.14) 0)`,
              }}
            >
              <span className="block h-full w-full rounded-full bg-white" />
            </span>
            <span className="truncate font-medium text-foreground">{activeLabel}</span>
            <ChevronDown
              className={cn(
                "h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-150",
                isOpen && "rotate-180"
              )}
              strokeWidth={1.7}
            />
          </span>

          <span className="shrink-0 rounded-full bg-accent-primary/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-accent-primary tabular-nums">
            {percent}%
          </span>
        </button>
      </div>
    </div>
  );
}
