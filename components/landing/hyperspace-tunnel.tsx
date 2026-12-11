"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion, useScroll, useVelocity } from "framer-motion";

interface HyperspaceTunnelProps {
  warpPulseKey?: number;
}

interface StarParticle {
  x: number;
  y: number;
  z: number;
  prevZ: number;
  color: string;
  size: number;
}

const STAR_COLORS = [
  "rgba(236, 239, 244, 0.72)",
  "rgba(91, 156, 246, 0.85)",
  "rgba(46, 196, 146, 0.85)",
  "rgba(236, 239, 244, 0.45)",
];

function createStar(width: number, height: number, randomZ = true): StarParticle {
  const spread = Math.max(width, height, 1000) * 1.15;
  const z = randomZ ? Math.random() * 1200 + 80 : 1200 + Math.random() * 180;
  return {
    x: (Math.random() - 0.5) * spread,
    y: (Math.random() - 0.5) * spread,
    z,
    prevZ: z,
    color: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)],
    size: 0.9 + Math.random() * 1.4,
  };
}

export function HyperspaceTunnel({ warpPulseKey = 0 }: HyperspaceTunnelProps) {
  const prefersReducedMotion = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const warpUntilRef = useRef<number>(0);
  const pointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const scrollBoostRef = useRef<number>(0);

  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (warpPulseKey > 0) {
      warpUntilRef.current = performance.now() + 920;
    }
  }, [warpPulseKey]);

  useEffect(() => {
    const unsubscribe = scrollVelocity.on("change", (latest) => {
      const normalized = Math.min(28, Math.abs(latest) / 65);
      if (normalized > scrollBoostRef.current) {
        scrollBoostRef.current = normalized;
      }
    });
    return () => unsubscribe();
  }, [scrollVelocity]);

  useEffect(() => {
    if (!mounted) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const stars: StarParticle[] = Array.from({ length: 185 }, () =>
      createStar(width, height, true)
    );

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const handlePointerMove = (e: PointerEvent) => {
      pointerRef.current = {
        x: (e.clientX / Math.max(width, 1) - 0.5) * 90,
        y: (e.clientY / Math.max(height, 1) - 0.5) * 60,
      };
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    const drawStaticFrame = () => {
      ctx.clearRect(0, 0, width, height);
      const cx = width * 0.5;
      const cy = height * 0.44;
      const focal = Math.min(width, height) * 0.65;

      for (const star of stars) {
        const sx = cx + (star.x / star.z) * focal;
        const sy = cy + (star.y / star.z) * focal;
        if (sx < -20 || sx > width + 20 || sy < -20 || sy > height + 20) continue;
        const alpha = Math.max(0.15, 1 - star.z / 1300);
        ctx.fillStyle = star.color;
        ctx.globalAlpha = alpha * 0.65;
        ctx.beginPath();
        ctx.arc(sx, sy, star.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    if (prefersReducedMotion) {
      drawStaticFrame();
      return () => {
        window.removeEventListener("resize", resize);
        window.removeEventListener("pointermove", handlePointerMove);
      };
    }

    let rafId = 0;
    let lastTime = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.008, (now - lastTime) / 1000));
      lastTime = now;

      const isWarping = now < warpUntilRef.current;
      const warpRatio = isWarping
        ? Math.max(0, (warpUntilRef.current - now) / 920)
        : 0;

      // Decay scroll boost smoothly
      scrollBoostRef.current *= 0.92;
      const speed = 3.2 + scrollBoostRef.current * 2.1 + warpRatio * 42;

      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5 + pointerRef.current.x;
      const cy = height * 0.42 + pointerRef.current.y;
      const focal = Math.min(width, height) * 0.68;

      // Subtle tunnel focal glow during warp or fast scroll
      if (warpRatio > 0.02 || scrollBoostRef.current > 1.5) {
        const glowAlpha = Math.min(0.22, warpRatio * 0.22 + scrollBoostRef.current * 0.008);
        const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, Math.max(width, height) * 0.45);
        grad.addColorStop(0, `rgba(46, 196, 146, ${glowAlpha})`);
        grad.addColorStop(0.35, `rgba(91, 156, 246, ${glowAlpha * 0.55})`);
        grad.addColorStop(1, "rgba(11, 13, 16, 0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      for (let i = 0; i < stars.length; i += 1) {
        const star = stars[i];
        star.prevZ = star.z;
        star.z -= speed * (dt * 60);

        if (star.z <= 12) {
          stars[i] = createStar(width, height, false);
          continue;
        }

        const sx = cx + (star.x / star.z) * focal;
        const sy = cy + (star.y / star.z) * focal;
        const trailZ = star.prevZ + (warpRatio > 0 ? warpRatio * 45 : 6);
        const px = cx + (star.x / trailZ) * focal;
        const py = cy + (star.y / trailZ) * focal;

        if (
          (sx < -60 || sx > width + 60 || sy < -60 || sy > height + 60) &&
          (px < -60 || px > width + 60 || py < -60 || py > height + 60)
        ) {
          if (star.z < 180) {
            stars[i] = createStar(width, height, false);
          }
          continue;
        }

        const depthFactor = Math.max(0.1, 1 - star.z / 1250);
        const streakWidth = star.size * (0.65 + depthFactor * 1.15 + warpRatio * 0.9);

        ctx.strokeStyle = star.color;
        ctx.lineWidth = streakWidth;
        ctx.lineCap = "round";
        ctx.globalAlpha = Math.min(0.95, depthFactor * (0.55 + warpRatio * 0.55));
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(sx, sy);
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handlePointerMove);
    };
  }, [mounted, prefersReducedMotion]);

  if (!mounted) {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      data-hyperspace-tunnel="true"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 opacity-85"
    />
  );
}
