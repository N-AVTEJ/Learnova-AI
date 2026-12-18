"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { DRAW_EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface KineticTextRevealProps {
  text: string;
  className?: string;
  accentWord?: string;
  delay?: number;
}

export function KineticTextReveal({
  text,
  className,
  accentWord,
  delay = 0.08,
}: KineticTextRevealProps) {
  const words = text.split(" ");

  return (
    <span className={cn("inline-block", className)} style={{ perspective: "900px" }}>
      {words.map((word, idx) => {
        const cleanWord = word.replace(/[^a-zA-Z0-9-]/g, "");
        const isAccent =
          accentWord && cleanWord.toLowerCase() === accentWord.toLowerCase();

        return (
          <span
            key={`${word}-${idx}`}
            className="mr-[0.26em] inline-block overflow-hidden align-bottom last:mr-0"
          >
            <motion.span
              className={cn(
                "inline-block will-change-transform",
                isAccent && "gradient-text"
              )}
              initial={{ y: "115%", rotateX: -32, opacity: 0 }}
              animate={{ y: "0%", rotateX: 0, opacity: 1 }}
              transition={{
                duration: 0.72,
                delay: delay + idx * 0.065,
                ease: DRAW_EASE,
              }}
              style={{ transformOrigin: "50% 100%" }}
            >
              {word}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
}

interface ScrubWordProps {
  word: string;
  index: number;
  total: number;
  progress: MotionValue<number>;
  highlight?: boolean;
}

function ScrubWord({ word, index, total, progress, highlight }: ScrubWordProps) {
  const start = (index / total) * 0.78;
  const end = Math.min(1, start + 0.24);
  const opacity = useTransform(progress, [start, end], [0.18, 1]);
  const y = useTransform(progress, [start, end], [10, 0]);

  return (
    <motion.span
      style={{ opacity, y }}
      className={cn(
        "mr-[0.28em] inline-block will-change-transform last:mr-0",
        highlight && "text-accent-primary"
      )}
    >
      {word}
    </motion.span>
  );
}

interface ScrollScrubTextProps {
  text: string;
  className?: string;
}

export function ScrollScrubText({
  text,
  className,
}: ScrollScrubTextProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 0.88", "end 0.48"],
  });

  const words = text.split(" ");

  return (
    <div ref={containerRef} data-scroll-scrub-text="true" className={className}>
      <p className="text-h1 sm:text-display max-w-[65ch] font-semibold leading-[1.18] tracking-tight text-foreground">
        {words.map((word, idx) => {
          return (
            <ScrubWord
              key={`${word}-${idx}`}
              word={word}
              index={idx}
              total={words.length}
              progress={scrollYProgress}
            />
          );
        })}
      </p>
    </div>
  );
}
