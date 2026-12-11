"use client";

import { useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { SNAPPY_SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface Scroll3DStageProps {
  children: React.ReactNode;
  className?: string;
}

export function Scroll3DStage({ children, className }: Scroll3DStageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ["start end", "end start"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 26,
    mass: 0.6,
  });

  const rotateX = useTransform(smoothProgress, [0, 0.45, 1], [16, 0, -10]);
  const rotateY = useTransform(smoothProgress, [0, 0.45, 1], [-5, 0, 5]);
  const scale = useTransform(smoothProgress, [0, 0.45, 1], [0.93, 1.02, 0.96]);
  const y = useTransform(smoothProgress, [0, 0.45, 1], [28, 0, -20]);

  return (
    <div
      ref={stageRef}
      style={{ perspective: "1400px" }}
      className={cn("relative", className)}
    >
      <motion.div
        data-scroll-3d-stage="true"
        style={{
          rotateX,
          rotateY,
          scale,
          y,
          transformStyle: "preserve-3d",
        }}
        className="will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}

interface TiltCard3DProps {
  children: React.ReactNode;
  className?: string;
  onCardClick?: () => void;
}

interface RippleWave {
  id: number;
  x: number;
  y: number;
}

export function TiltCard3D({ children, className, onCardClick }: TiltCard3DProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [ripples, setRipples] = useState<RippleWave[]>([]);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const spotX = useMotionValue(50);
  const spotY = useMotionValue(50);

  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [7, -7]), {
    stiffness: 320,
    damping: 28,
  });
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-7, 7]), {
    stiffness: 320,
    damping: 28,
  });

  const spotlightBg = useMotionTemplate`radial-gradient(320px circle at ${spotX}% ${spotY}%, rgba(46, 196, 146, 0.14), rgba(91, 156, 246, 0.08) 42%, transparent 75%)`;

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(rect.width, 1);
    const py = (e.clientY - rect.top) / Math.max(rect.height, 1);
    mouseX.set(px - 0.5);
    mouseY.set(py - 0.5);
    spotX.set(px * 100);
    spotY.set(py * 100);
  }

  function handlePointerLeave() {
    mouseX.set(0);
    mouseY.set(0);
    spotX.set(50);
    spotY.set(50);
  }

  function handleClick(e: React.MouseEvent<HTMLDivElement>) {
    const el = cardRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      const id = Date.now() + Math.random();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      setRipples((prev) => [...prev.slice(-2), { id, x, y }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 650);
    }
    onCardClick?.();
  }

  return (
    <div style={{ perspective: "1000px" }} className={cn("h-full", className)}>
      <motion.div
        ref={cardRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClick={handleClick}
        style={{
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
        }}
        whileHover={{ y: -4 }}
        whileTap={{ scale: 0.975 }}
        transition={SNAPPY_SPRING}
        className="group relative h-full overflow-hidden rounded-xl will-change-transform"
      >
        {/* Dynamic pointer spotlight sheen */}
        <motion.div
          aria-hidden="true"
          style={{ background: spotlightBg }}
          className="pointer-events-none absolute inset-0 z-20 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
        />

        {/* Object-click shockwave ripples */}
        <AnimatePresence>
          {ripples.map((ripple) => (
            <motion.span
              key={ripple.id}
              aria-hidden="true"
              initial={{ scale: 0, opacity: 0.65 }}
              animate={{ scale: 4.5, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              style={{ left: ripple.x - 40, top: ripple.y - 40 }}
              className="pointer-events-none absolute z-20 h-20 w-20 rounded-full border border-accent-primary/60 bg-accent-primary/15"
            />
          ))}
        </AnimatePresence>

        {children}
      </motion.div>
    </div>
  );
}
