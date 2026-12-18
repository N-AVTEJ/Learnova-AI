"use client";

import { useState, type FC } from "react";
import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { SNAPPY_SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface WatermelonTabItem {
  id: string;
  label: string;
}

interface WatermelonTabsProps {
  tabs: WatermelonTabItem[];
  activeId?: string;
  defaultActiveId?: string;
  onChange?: (id: string) => void;
  layoutId?: string;
  className?: string;
}

/** Adapted from Watermelon UI ContinuousTabs for Blue & White glass surfaces. */
export const WatermelonTabs: FC<WatermelonTabsProps> = ({
  tabs,
  activeId,
  defaultActiveId,
  onChange,
  layoutId = "watermelon-tabs-pill",
  className,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [internalActive, setInternalActive] = useState<string>(
    defaultActiveId ?? tabs[0]?.id ?? ""
  );
  const active = activeId ?? internalActive;

  function handleSelect(id: string) {
    if (activeId === undefined) {
      setInternalActive(id);
    }
    onChange?.(id);
  }

  return (
    <LayoutGroup id={layoutId}>
      <nav
        aria-label="Section tabs"
        className={cn(
          "relative inline-flex max-w-full shrink-0 flex-wrap items-center gap-1 rounded-full border border-border-strong bg-white/80 p-1 shadow-[0_8px_24px_rgba(15,43,102,0.08),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-md sm:flex-nowrap",
          className
        )}
      >
        {tabs.map((tab) => {
          const isActive = active === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSelect(tab.id)}
              aria-pressed={isActive}
              className={cn(
                "relative isolate rounded-full px-3.5 py-1.5 text-caption font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary sm:px-4 sm:py-2",
                isActive
                  ? "text-white"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {isActive ? (
                <motion.span
                  layoutId={layoutId}
                  transition={prefersReducedMotion ? { duration: 0 } : SNAPPY_SPRING}
                  className="absolute inset-0 -z-10 rounded-full bg-brand-gradient shadow-[0_4px_14px_rgba(29,78,216,0.28)]"
                />
              ) : null}
              <span className="relative z-10 whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </LayoutGroup>
  );
};
