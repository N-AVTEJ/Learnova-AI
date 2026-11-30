import type { Transition, Variants } from "framer-motion";

export const GENTLE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const TACTILE_SPRING: Transition = {
  type: "spring",
  stiffness: 380,
  damping: 28,
  mass: 0.7,
};

export const SNAPPY_SPRING: Transition = {
  type: "spring",
  stiffness: 480,
  damping: 32,
  mass: 0.55,
};

export const SOFT_SPRING: Transition = {
  type: "spring",
  stiffness: 240,
  damping: 26,
  mass: 0.85,
};

export const ENGINEER_SPRING: Transition = {
  type: "spring",
  stiffness: 420,
  damping: 30,
  mass: 0.65,
};

export const DRAW_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const VIEWPORT_ONCE = {
  once: true,
  amount: 0.15,
} as const;

export const staggerContainer = (stagger = 0.055, delayChildren = 0.02): Variants => ({
  hidden: {},
  visible: {
    transition: {
      staggerChildren: stagger,
      delayChildren,
    },
  },
});

export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.34,
      ease: GENTLE_EASE,
    },
  },
};

export const fadeSlideUp: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.32,
      ease: GENTLE_EASE,
    },
  },
};
