"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
} from "framer-motion";
import { Button } from "@/components/ui";
import { DRAW_EASE } from "@/lib/motion";

const TOTAL_FRAMES = 64;

interface HeroChapter {
  id: string;
  headline: string;
  sentence: string;
}

const CHAPTERS: HeroChapter[] = [
  {
    id: "structure",
    headline: "Master computer science through structured practice",
    sentence: "Trace prerequisite concepts, test your depth, and close every gap.",
  },
  {
    id: "prerequisites",
    headline: "Spot weak prerequisites before they stall progress",
    sentence: "Your knowledge graph highlights every dependency you need to revise next.",
  },
  {
    id: "adaptive",
    headline: "Adaptive diagnostics calibrate to your exact level",
    sentence: "Question difficulty shifts live and updates mastery across your workspace.",
  },
];

function frameSrc(index: number): string {
  const num = String(Math.min(TOTAL_FRAMES, Math.max(1, index + 1))).padStart(3, "0");
  return `/hero-frames/frame-${num}.webp`;
}

function MaskedHeadline({ text }: { text: string }) {
  const words = text.split(" ");
  return (
    <span className="inline-block">
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          className="mr-[0.26em] inline-block overflow-hidden align-bottom last:mr-0"
        >
          <motion.span
            className="inline-block will-change-transform"
            initial={{ y: "110%", opacity: 0 }}
            animate={{ y: "0%", opacity: 1 }}
            exit={{ y: "-60%", opacity: 0, transition: { duration: 0.12, ease: DRAW_EASE } }}
            transition={{
              duration: 0.42,
              delay: idx * 0.035,
              ease: DRAW_EASE,
            }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

export function ScrollVideoHero() {
  const prefersReducedMotion = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [chapterIndex, setChapterIndex] = useState(0);

  const runwayRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imagesRef = useRef<(HTMLImageElement | null)[]>([]);
  const drawnFrameRef = useRef<number>(-1);

  const { scrollYProgress } = useScroll({
    target: runwayRef,
    offset: ["start start", "end end"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    mass: 0.5,
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  // Preload all 64 WebP frames into memory for instantaneous zero-jank scrubbing
  useEffect(() => {
    if (!mounted) return;
    let active = true;
    const loaded: (HTMLImageElement | null)[] = Array(TOTAL_FRAMES).fill(null);

    const drawImageToCanvas = (img: HTMLImageElement) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const scale = Math.max(rect.width / img.naturalWidth, rect.height / img.naturalHeight);
      const drawW = img.naturalWidth * scale;
      const drawH = img.naturalHeight * scale;
      const dx = (rect.width - drawW) * 0.5;
      const dy = (rect.height - drawH) * 0.5;

      ctx.clearRect(0, 0, rect.width, rect.height);
      ctx.drawImage(img, dx, dy, drawW, drawH);
    };

    for (let i = 0; i < TOTAL_FRAMES; i += 1) {
      const img = new window.Image();
      img.decoding = "async";
      img.src = frameSrc(i);
      img.onload = () => {
        if (!active) return;
        loaded[i] = img;
        imagesRef.current[i] = img;
        if (i === 0 && drawnFrameRef.current <= 0) {
          drawnFrameRef.current = 0;
          drawImageToCanvas(img);
        }
      };
    }

    const handleResize = () => {
      const idx = Math.max(0, drawnFrameRef.current);
      const img = imagesRef.current[idx] ?? imagesRef.current[0];
      if (img) drawImageToCanvas(img);
    };

    window.addEventListener("resize", handleResize);
    return () => {
      active = false;
      window.removeEventListener("resize", handleResize);
    };
  }, [mounted]);

  // Scrub video frame and hero chapter cleanly on scroll
  useEffect(() => {
    if (!mounted) return;

    const renderIndex = (frameIdx: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Find exact frame or nearest already-decoded frame
      let img = imagesRef.current[frameIdx];
      if (!img) {
        for (let offset = 1; offset < TOTAL_FRAMES; offset += 1) {
          if (frameIdx - offset >= 0 && imagesRef.current[frameIdx - offset]) {
            img = imagesRef.current[frameIdx - offset];
            break;
          }
          if (frameIdx + offset < TOTAL_FRAMES && imagesRef.current[frameIdx + offset]) {
            img = imagesRef.current[frameIdx + offset];
            break;
          }
        }
      }
      if (!img) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const scale = Math.max(rect.width / img.naturalWidth, rect.height / img.naturalHeight);
      const drawW = img.naturalWidth * scale;
      const drawH = img.naturalHeight * scale;
      const dx = (rect.width - drawW) * 0.5;
      const dy = (rect.height - drawH) * 0.5;

      ctx.clearRect(0, 0, rect.width, rect.height);
      ctx.drawImage(img, dx, dy, drawW, drawH);
      drawnFrameRef.current = frameIdx;
    };

    const source = prefersReducedMotion ? scrollYProgress : smoothProgress;
    const unsub = source.on("change", (p) => {
      const clamped = Math.min(1, Math.max(0, p));
      const frameIdx = Math.min(TOTAL_FRAMES - 1, Math.floor(clamped * TOTAL_FRAMES));
      setCurrentFrame(frameIdx);
      if (!prefersReducedMotion) {
        renderIndex(frameIdx);
      }
      if (clamped < 0.36) {
        setChapterIndex(0);
      } else if (clamped < 0.7) {
        setChapterIndex(1);
      } else {
        setChapterIndex(2);
      }
    });

    return () => unsub();
  }, [mounted, prefersReducedMotion, scrollYProgress, smoothProgress]);

  const chapter = CHAPTERS[chapterIndex] ?? CHAPTERS[0];
  const frameLabel = `${String(currentFrame + 1).padStart(2, "0")} / ${TOTAL_FRAMES}`;

  return (
    <section
      ref={runwayRef}
      id="hero"
      aria-label="Learnova AI overview"
      className="relative min-h-[260dvh] w-full"
    >
      <div className="sticky top-14 flex h-[calc(100dvh-3.5rem)] min-h-[540px] w-full items-center justify-center overflow-hidden px-4 py-6 sm:px-6">
        {/* Background Video Frame Stage */}
        <div
          aria-hidden="true"
          className="absolute inset-0 overflow-hidden bg-surface-elevated"
        >
          {/* Immediate LCP frame visible without JS */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/hero-frames/frame-001.webp"
            alt="Developer laptop keyboard in blue ambient lighting"
            fetchPriority="high"
            className="h-full w-full object-cover"
          />

          {/* Scroll-scrubbed 64-frame canvas */}
          {mounted ? (
            <canvas
              ref={canvasRef}
              data-video-frame-canvas="true"
              data-current-frame={currentFrame + 1}
              className="absolute inset-0 h-full w-full"
            />
          ) : null}

          {/* Blue-and-white frosted wash ensuring high contrast over video */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(244, 248, 255, 0.58) 0%, rgba(234, 242, 255, 0.36) 45%, rgba(244, 248, 255, 0.86) 100%)",
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 75% 65% at 50% 45%, rgba(255, 255, 255, 0.48), rgba(29, 78, 216, 0.14) 100%)",
            }}
          />
        </div>

        {/* Centered Frosted Glassmorphic Hero Card */}
        <div className="relative z-10 mx-auto w-full max-w-4xl">
          <div className="glass-panel-hero rounded-2xl p-6 sm:p-10 lg:p-12">
            <div className="space-y-5">
              <div className="min-h-[7.5rem] sm:min-h-[8.5rem]">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={chapter.id}
                    data-hero-chapter={chapter.id}
                    exit={{ opacity: 0, transition: { duration: 0.12 } }}
                    className="space-y-4"
                  >
                    <h1 className="text-h1 sm:text-display max-w-3xl text-foreground">
                      <MaskedHeadline text={chapter.headline} />
                    </h1>
                    <motion.p
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.32, delay: 0.1, ease: DRAW_EASE }}
                      className="max-w-xl text-body leading-relaxed text-muted-foreground sm:text-[1.0625rem]"
                    >
                      {chapter.sentence}
                    </motion.p>
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button variant="primary" size="lg" asChild>
                  <Link href="/dashboard">Start learning</Link>
                </Button>
                <Button variant="secondary" size="lg" asChild>
                  <Link href="/knowledge-graph">Open learning map</Link>
                </Button>
              </div>

              {/* Scroll-driven frame progress bar */}
              <div className="pt-4">
                <div className="flex items-center justify-between text-caption text-muted-foreground">
                  <span>Scroll to scrub video sequence</span>
                  <span className="font-mono text-foreground tabular-nums">
                    Frame {frameLabel}
                  </span>
                </div>
                <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-accent-primary/15">
                  <motion.div
                    className="h-full w-full origin-left rounded-full bg-brand-gradient"
                    style={{ scaleX: smoothProgress }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
