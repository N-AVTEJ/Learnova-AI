import type { Transition, Variants } from "framer-motion";

/** Unified precision easing curve across all UI transitions */
export const GENTLE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const DRAW_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

/** Damped mechanical springs — crisp settle, zero bounce */
export const TACTILE_SPRING: Transition = {
  type: "spring",
  stiffness: 420,
  damping: 34,
  mass: 0.7,
};

export const SNAPPY_SPRING: Transition = {
  type: "spring",
  stiffness: 500,
  damping: 36,
  mass: 0.6,
};

export const SOFT_SPRING: Transition = {
  type: "spring",
  stiffness: 280,
  damping: 30,
  mass: 0.85,
};

export const ENGINEER_SPRING: Transition = {
  type: "spring",
  stiffness: 440,
  damping: 34,
  mass: 0.65,
};

/** Standard durations */
export const DURATION_FAST = 0.16;
export const DURATION_BASE = 0.24;
export const DURATION_ENTER = 0.32;

/** Reusable Framer Motion variants */
export const PAGE_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: DURATION_ENTER,
      ease: GENTLE_EASE,
      when: "beforeChildren",
      staggerChildren: 0.05,
    },
  },
};

export const STAGGER_CONTAINER: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.055,
      delayChildren: 0.04,
    },
  },
};

export const STAGGER_ITEM: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.28,
      ease: GENTLE_EASE,
    },
  },
};

export const FADE_UP: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.32,
      ease: GENTLE_EASE,
    },
  },
};

export const VIEWPORT_ONCE = {
  once: true,
  amount: 0.15 as const,
};
