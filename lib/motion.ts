import type { Transition } from "framer-motion";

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
