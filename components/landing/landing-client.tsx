"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  Bot,
  BrainCircuit,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Code2,
  Cpu,
  Database,
  Flame,
  GitBranch,
  Layers,
  Network,
  Sparkles,
  Target,
  Terminal,
  TrendingUp,
  Zap,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ProgressBar,
  ProgressRing,
} from "@/components/ui";
import { KnowledgeGraphPreview } from "@/components/landing/knowledge-graph-preview";
import {
  MotionReveal,
  StaggerGrid,
  StaggerItem,
} from "@/components/shared/page-transition";
import { SNAPPY_SPRING, TACTILE_SPRING } from "@/lib/motion";

const CURRICULUM_TRACKS = [
  {
    slug: "dsa-foundations",
    title: "Data Structures & Algorithms",
    difficulty: "Intermediate",
    concepts: 4,
    focus: "Arrays, Recursion, Binary Trees & Graph Traversals",
    href: "/assessments?course=dsa-foundations",
    color: "from-purple-500/20 to-blue-500/20",
    border: "hover:border-purple-500/40",
  },
  {
    slug: "python-fastapi",
    title: "Python & FastAPI Engineering",
    difficulty: "Beginner",
    concepts: 3,
    focus: "Type Hints, Pydantic V2 Schemas, Dependency Injection",
    href: "/assessments?course=python-fastapi",
    color: "from-blue-500/20 to-emerald-500/20",
    border: "hover:border-blue-500/40",
  },
  {
    slug: "system-design",
    title: "Distributed Systems & Telemetry",
    difficulty: "Advanced",
    concepts: 5,
    focus: "Event-Driven Queues, CAP Theorem, Cache Coherence",
    href: "/tutor?topic=Distributed+Systems",
    color: "from-emerald-500/20 to-amber-500/20",
    border: "hover:border-emerald-500/40",
  },
];

const FEATURES = [
  {
    icon: GitBranch,
    iconColor: "text-purple-400",
    badge: "Knowledge Graph",
    badgeVariant: "outline" as const,
    title: "Prerequisite DAG Mapping",
    description:
      "Every course is modeled as a directed acyclic concept graph (DAG). The engine ensures you master foundational nodes before unblocking advanced concepts.",
  },
  {
    icon: BrainCircuit,
    iconColor: "text-blue-400",
    badge: "Adaptive",
    badgeVariant: "accent" as const,
    title: "Decay-Calibrated Mastery",
    description:
      "Deterministic Bayesian-weighted scoring tracks test accuracy and time decay per concept, surfacing precise revision signals before knowledge fades.",
  },
  {
    icon: Bot,
    iconColor: "text-emerald-400",
    badge: "Gemini 2.5",
    badgeVariant: "success" as const,
    title: "SSE-Streamed AI Tutor",
    description:
      "Interact with low-latency streaming technical explanations, runnable syntax-highlighted code blocks, and on-demand generated practice questions.",
  },
  {
    icon: ClipboardCheck,
    iconColor: "text-amber-400",
    badge: "Diagnostic",
    badgeVariant: "warning" as const,
    title: "Adaptive Assessment Engine",
    description:
      "Diagnostic MCQs and live code execution challenges that automatically modulate question difficulty (L1–L5) based on your instant response patterns.",
  },
];

const STEPS = [
  {
    step: "01",
    icon: Layers,
    title: "Deconstruct Curriculum",
    description:
      "Atomic concept nodes with strictly validated prerequisite edges form your interactive roadmap.",
  },
  {
    step: "02",
    icon: Bot,
    title: "Deep-Dive with AI Tutor",
    description:
      "Context-aware streaming dialogue explaining edge cases, complexity trade-offs, and architecture.",
  },
  {
    step: "03",
    icon: Target,
    title: "Adaptive Calibration",
    description:
      "High-signal diagnostic tests calibrate difficulty in real-time, pinpointing knowledge gaps immediately.",
  },
  {
    step: "04",
    icon: TrendingUp,
    title: "Continuous Mastery Twin",
    description:
      "Real-time telemetry illuminates your mastery graph, calculating optimal next-revision targets.",
  },
];

export function LandingClient() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <main className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16">
      {/* Architectural Grid Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[640px] bg-grid-masked"
      />

      {/* Engineering Status Ticker Bar */}
      <MotionReveal className="mb-10 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-strong bg-surface-elevated/70 px-4 py-2 font-mono text-[11px] backdrop-blur-md shadow-sm">
        <div className="flex items-center gap-3">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          </span>
          <span className="text-foreground font-semibold">Learnova v1.4 Engine</span>
          <span className="text-muted-foreground hidden sm:inline">·</span>
          <span className="text-muted-foreground hidden sm:inline">Continuous Prerequisite Calibrator</span>
        </div>
        <div className="flex items-center gap-4 text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Cpu className="h-3 w-3 text-accent-violet" />
            <span>Sub-50ms DAG Compute</span>
          </span>
          <span className="flex items-center gap-1.5">
            <Database className="h-3 w-3 text-accent-blue" />
            <span>SQLite Embedded</span>
          </span>
        </div>
      </MotionReveal>

      {/* Hero: Asymmetric Engineering Split */}
      <section className="grid items-center gap-10 lg:grid-cols-12 lg:gap-8">
        <StaggerGrid stagger={0.06} className="space-y-6 lg:col-span-5">
          <StaggerItem>
            <div className="inline-flex items-center gap-2 rounded-full border border-accent-violet/30 bg-accent-violet/10 px-3 py-1 font-mono text-[11px] text-purple-300">
              <Sparkles className="h-3 w-3 text-accent-violet" />
              <span>Next-Gen Technical Learning Twin</span>
            </div>
          </StaggerItem>

          <StaggerItem>
            <h1 className="text-h1 sm:text-[2.85rem] sm:leading-[1.08] tracking-tight text-foreground font-bold">
              Engineering-grade mastery, powered by <span className="gradient-text">prerequisite DAGs</span>
            </h1>
          </StaggerItem>

          <StaggerItem>
            <p className="max-w-lg text-body text-muted-foreground leading-relaxed">
              Learnova AI decomposes dense technical curricula into directed concept graphs, streams sub-second explanations with Gemini, and adapts diagnostic challenges in real-time.
            </p>
          </StaggerItem>

          <StaggerItem>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <motion.div whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Button variant="primary" size="lg" asChild className="shadow-glow">
                  <Link href="/dashboard">
                    Launch Workspace
                    <ArrowRight className="h-4 w-4 ml-1" />
                  </Link>
                </Button>
              </motion.div>
              <Button variant="secondary" size="lg" asChild>
                <Link href="/knowledge-graph">Explore Concept Twin</Link>
              </Button>
            </div>
          </StaggerItem>

          <StaggerItem>
            <div className="grid grid-cols-3 gap-4 border-t border-border pt-5 font-mono">
              <div>
                <p className="text-h3 text-foreground tabular-nums font-bold">35+</p>
                <p className="text-[11px] text-muted-foreground">Mapped concepts</p>
              </div>
              <div>
                <p className="text-h3 text-foreground tabular-nums font-bold">L1–L5</p>
                <p className="text-[11px] text-muted-foreground">Dynamic difficulty</p>
              </div>
              <div>
                <p className="text-h3 text-foreground tabular-nums font-bold">&lt;80ms</p>
                <p className="text-[11px] text-muted-foreground">SSE stream latency</p>
              </div>
            </div>
          </StaggerItem>
        </StaggerGrid>

        <MotionReveal delay={0.14} className="lg:col-span-7">
          <KnowledgeGraphPreview />
        </MotionReveal>
      </section>

      {/* Featured Curriculum Tracks */}
      <section className="mt-20 space-y-6">
        <MotionReveal>
          <div className="flex flex-col gap-2 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-caption text-purple-300 uppercase tracking-wider">
                Production Curricula
              </p>
              <h2 className="mt-1 text-h2 text-foreground font-bold">
                Calibrated Engineering Tracks
              </h2>
            </div>
            <Link
              href="/assessments"
              className="inline-flex items-center gap-1.5 font-mono text-caption text-accent-blue hover:underline underline-offset-4"
            >
              Browse all diagnostics <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </MotionReveal>

        <StaggerGrid inView stagger={0.08} className="grid gap-4 md:grid-cols-3">
          {CURRICULUM_TRACKS.map((track) => (
            <StaggerItem key={track.slug}>
              <Link href={track.href} className="block group h-full">
                <Card
                  variant="glass"
                  className={`h-full p-5 transition-all duration-200 border-border group-hover:shadow-glow group-hover:-translate-y-1 ${track.border}`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <Badge variant="accent" className="font-mono text-[10px] uppercase">
                      {track.difficulty}
                    </Badge>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {track.concepts} Concepts
                    </span>
                  </div>
                  <h3 className="text-h3 font-semibold text-foreground group-hover:text-accent-violet transition-colors">
                    {track.title}
                  </h3>
                  <p className="mt-2 text-caption text-muted-foreground line-clamp-2">
                    {track.focus}
                  </p>
                  <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                    <span className="font-mono text-[11px] text-emerald-400 flex items-center gap-1">
                      <Zap className="h-3 w-3" /> Diagnostic Ready
                    </span>
                    <span className="text-caption text-foreground font-medium flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                      Start Track <ArrowRight className="h-3 w-3" />
                    </span>
                  </div>
                </Card>
              </Link>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </section>

      {/* Core Architecture Features */}
      <section className="mt-24 space-y-8">
        <MotionReveal>
          <div className="flex flex-col gap-3 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-caption text-purple-300 uppercase tracking-wider">
                System Capabilities
              </p>
              <h2 className="mt-1 text-h1 text-foreground font-bold">
                Built for deep comprehension
              </h2>
            </div>
            <p className="max-w-md text-body text-muted-foreground">
              Every interaction updates your concept mastery telemetry. No static quizzes, no artificial walls.
            </p>
          </div>
        </MotionReveal>

        <StaggerGrid inView stagger={0.06} className="grid gap-5 sm:grid-cols-2">
          {FEATURES.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <StaggerItem key={feature.title} className="h-full">
                <Card
                  variant={index === 0 || index === 3 ? "glass" : "default"}
                  interactive
                  className="flex h-full flex-col justify-between p-1"
                >
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <motion.div
                        whileHover={prefersReducedMotion ? undefined : { rotate: 6, scale: 1.08 }}
                        transition={SNAPPY_SPRING}
                        className="flex h-10 w-10 items-center justify-center rounded-lg border border-border-strong bg-surface-elevated"
                      >
                        <Icon className={`h-5 w-5 ${feature.iconColor}`} />
                      </motion.div>
                      <Badge variant={feature.badgeVariant} className="font-mono text-[10px] uppercase">
                        {feature.badge}
                      </Badge>
                    </div>
                    <CardTitle className="pt-3 text-h3">{feature.title}</CardTitle>
                    <CardDescription className="text-caption leading-relaxed">
                      {feature.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-2">
                    {index === 0 ? (
                      <ProgressBar value={88} showLabel />
                    ) : index === 1 ? (
                      <div className="flex items-center gap-3">
                        <ProgressRing value={92} size={48} strokeWidth={4.5} />
                        <span className="font-mono text-[11px] text-muted-foreground">
                          Recency-weighted confidence: 92%
                        </span>
                      </div>
                    ) : index === 2 ? (
                      <div className="flex items-center justify-between rounded-md border border-border bg-surface-elevated/50 px-3 py-2 font-mono text-[11px]">
                        <span className="text-muted-foreground">POST /api/chat (SSE Stream)</span>
                        <span className="text-emerald-400 font-semibold flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" /> 200 OK
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between rounded-md border border-border bg-surface-elevated/50 px-3 py-2 font-mono text-[11px]">
                        <span className="text-muted-foreground">POST /api/assessments/adaptive/answer</span>
                        <span className="text-purple-300 font-semibold">+25 XP Live</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </section>

      {/* Execution Pipeline */}
      <section className="mt-24 space-y-8">
        <MotionReveal>
          <div className="flex flex-col gap-2 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-caption text-blue-300 uppercase tracking-wider">
                Execution Pipeline
              </p>
              <h2 className="mt-1 text-h1 text-foreground font-bold">
                Closed-Loop Telemetry
              </h2>
            </div>
            <p className="font-mono text-caption text-muted-foreground">
              Deterministic 4-phase learning state machine
            </p>
          </div>
        </MotionReveal>

        <StaggerGrid inView stagger={0.07} className="grid gap-0 divide-y divide-border rounded-xl border border-border bg-surface/70 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <StaggerItem key={item.step} className="h-full">
                <div className="group flex h-full flex-col justify-between p-6 transition-colors hover:bg-surface-elevated/60">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-caption font-bold text-purple-300">
                        STAGE {item.step}
                      </span>
                      <Icon className="h-4 w-4 text-muted-foreground transition-transform duration-200 group-hover:scale-110 group-hover:text-foreground" />
                    </div>
                    <h3 className="text-h3 font-semibold text-foreground">{item.title}</h3>
                    <p className="text-caption text-muted-foreground leading-relaxed">{item.description}</p>
                  </div>
                  <div className="mt-6 h-0.5 w-full bg-gradient-to-r from-accent-violet/50 via-accent-blue/30 to-transparent opacity-60 transition-opacity group-hover:opacity-100" />
                </div>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </section>

      {/* Footer CTA */}
      <MotionReveal className="mt-20">
        <Card variant="glass" interactive className="overflow-hidden border-border/80 shadow-glow">
          <CardContent className="flex flex-col items-start justify-between gap-6 p-8 sm:flex-row sm:items-center sm:p-10">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-2 font-mono text-caption text-purple-300">
                <Sparkles className="h-4 w-4" />
                <span>Ready to map your mastery?</span>
              </div>
              <h2 className="text-h1 text-foreground font-bold">
                Start your engineering journey with Learnova AI
              </h2>
              <p className="text-body text-muted-foreground">
                Access your personalized learning twin, live interactive DAG graph, and adaptive diagnostic challenges.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <motion.div whileHover={prefersReducedMotion ? undefined : { scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Button variant="primary" size="lg" asChild className="shadow-glow">
                  <Link href="/dashboard">
                    Get Started Free
                    <ArrowRight className="h-4 w-4 ml-1" />
                  </Link>
                </Button>
              </motion.div>
            </div>
          </CardContent>
        </Card>
      </MotionReveal>
    </main>
  );
}
