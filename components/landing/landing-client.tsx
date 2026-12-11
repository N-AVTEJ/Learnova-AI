"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Bot,
  BrainCircuit,
  ChevronRight,
  ClipboardCheck,
  GitBranch,
  Layers,
  Target,
  TrendingUp,
} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Badge,
  BorderBeam,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  NumberTicker,
} from "@/components/ui";
import { HyperspaceTunnel } from "@/components/landing/hyperspace-tunnel";
import { InteractiveNeuralCore } from "@/components/landing/interactive-orb";
import {
  KineticTextReveal,
  ScrollScrubText,
} from "@/components/landing/kinetic-text-reveal";
import { KnowledgeGraphPreview } from "@/components/landing/knowledge-graph-preview";
import { Scroll3DStage, TiltCard3D } from "@/components/landing/scroll-3d-stage";
import { RevealSection } from "@/components/shared/page-transition";
import {
  DRAW_EASE,
  GENTLE_EASE,
  STAGGER_CONTAINER,
  STAGGER_ITEM,
} from "@/lib/motion";

const CURRICULUM_TRACKS = [
  {
    slug: "dsa-foundations",
    title: "Data Structures & Algorithms",
    difficulty: "Intermediate",
    concepts: 4,
    focus: "Arrays, Recursion, Binary Trees & Graph Traversals",
    href: "/assessments?course=dsa-foundations",
  },
  {
    slug: "python-fastapi",
    title: "Python & FastAPI Engineering",
    difficulty: "Beginner",
    concepts: 3,
    focus: "Type Hints, Pydantic V2 Schemas, Dependency Injection",
    href: "/assessments?course=python-fastapi",
  },
  {
    slug: "system-design",
    title: "Distributed Systems & Telemetry",
    difficulty: "Advanced",
    concepts: 5,
    focus: "Event-Driven Queues, CAP Theorem, Cache Coherence",
    href: "/tutor?topic=Distributed+Systems",
  },
];

const FEATURES = [
  {
    icon: GitBranch,
    tag: "Learning Twin",
    title: "Prerequisite dependency map",
    description:
      "Follow how concepts connect, spot what is ready to learn next, and build on the foundations you have already verified.",
    meta: "Graph-backed mastery state",
  },
  {
    icon: BrainCircuit,
    tag: "Adaptive",
    title: "Pacing calibrated to your answers",
    description:
      "Question difficulty adjusts in real time based on your accuracy and confidence, focusing effort where it changes your score.",
    meta: "Dynamic difficulty engine",
  },
  {
    icon: Bot,
    tag: "Tutor",
    title: "Context-aware explanations",
    description:
      "Ask questions in plain language and work through targeted code examples grounded in your current mastery profile.",
    meta: "Streamed explanations & drills",
  },
  {
    icon: ClipboardCheck,
    tag: "Diagnostics",
    title: "Short check-ins that stick",
    description:
      "Diagnostic quizzes surface weak invariants early and update your concept graph immediately after every session.",
    meta: "Instant mastery recalculation",
  },
];

const STEPS = [
  {
    step: "01",
    icon: Layers,
    title: "Select a track",
    description:
      "Pick a subject and inspect the prerequisite graph before you start practicing.",
  },
  {
    step: "02",
    icon: Bot,
    title: "Work through concepts",
    description:
      "Use the tutor to clarify invariants, edge cases, and time/space trade-offs.",
  },
  {
    step: "03",
    icon: Target,
    title: "Run a diagnostic",
    description:
      "Answer adaptive questions that probe understanding rather than rote recall.",
  },
  {
    step: "04",
    icon: TrendingUp,
    title: "Track mastery",
    description:
      "Watch your knowledge graph and score trends update across every topic.",
  },
];

export function LandingClient() {
  const prefersReducedMotion = useReducedMotion();
  const [warpPulseKey, setWarpPulseKey] = useState(0);

  function triggerWarp() {
    setWarpPulseKey((prev) => prev + 1);
  }

  return (
    <main className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20">
      {/* Hyperspace 3D warp tunnel canvas */}
      <HyperspaceTunnel warpPulseKey={warpPulseKey} />

      {/* Architectural Grid Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[560px] bg-grid-masked"
      />

      {/* Hero: Asymmetric Engineering Split */}
      <section className="relative z-10 grid items-center gap-10 lg:grid-cols-12 lg:gap-10">
        <motion.div
          variants={STAGGER_CONTAINER}
          initial="hidden"
          animate="visible"
          className="relative z-10 space-y-6 lg:col-span-5"
        >
          <motion.div variants={STAGGER_ITEM}>
            <div className="inline-flex items-center gap-2 rounded-md border border-border-strong bg-surface px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
              <motion.span
                animate={prefersReducedMotion ? undefined : { opacity: [1, 0.35, 1] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
                className="h-1.5 w-1.5 rounded-full bg-accent-primary"
              />
              <span>Adaptive CS workspace</span>
            </div>
          </motion.div>

          <h1 className="text-h1 sm:text-display max-w-xl text-foreground">
            <KineticTextReveal
              text="Build real understanding, one concept at a time"
              accentWord="understanding"
            />
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.42, ease: DRAW_EASE }}
            className="max-w-lg text-body leading-relaxed text-muted-foreground"
          >
            Tough subjects get clearer when the prerequisite chain is visible.
            Learnova maps what you know, adapts practice to your level, and
            helps you reason through every gap.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.52, ease: DRAW_EASE }}
            className="flex flex-wrap items-center gap-3 pt-1"
          >
            <Button variant="primary" size="lg" asChild>
              <Link href="/dashboard" className="group">
                Start learning
                <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" strokeWidth={1.6} />
              </Link>
            </Button>
            <Button variant="secondary" size="lg" asChild>
              <Link href="/knowledge-graph">Open learning map</Link>
            </Button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.62, ease: DRAW_EASE }}
          >
            <InteractiveNeuralCore onWarpPulse={triggerWarp} />
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.72, ease: GENTLE_EASE }}
            className="grid grid-cols-3 gap-4 border-t border-border pt-5"
          >
            <div>
              <p className="font-mono text-h3 font-semibold text-foreground tabular-nums">
                Graph
              </p>
              <p className="mt-0.5 text-caption text-muted-foreground">
                Prerequisite map
              </p>
            </div>
            <div>
              <p className="font-mono text-h3 font-semibold text-foreground tabular-nums">
                Adaptive
              </p>
              <p className="mt-0.5 text-caption text-muted-foreground">
                Live difficulty
              </p>
            </div>
            <div>
              <p className="font-mono text-h3 font-semibold text-foreground tabular-nums">
                Verified
              </p>
              <p className="mt-0.5 text-caption text-muted-foreground">
                Mastery telemetry
              </p>
            </div>
          </motion.div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 22, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.16, ease: DRAW_EASE }}
          className="relative z-10 lg:col-span-7"
        >
          <Scroll3DStage>
            <KnowledgeGraphPreview onNodePulse={triggerWarp} />
          </Scroll3DStage>
        </motion.div>
      </section>

      {/* Scroll-scrubbed kinetic editorial statement */}
      <section className="relative z-10 mt-24 border-y border-border/80 bg-surface/45 px-2 py-14 backdrop-blur-sm sm:px-6 sm:py-20 rounded-2xl">
        <div className="mx-auto max-w-4xl space-y-4">
          <p className="font-mono text-caption text-accent-primary">
            Engineered learning loop
          </p>
          <ScrollScrubText
            text="Mastery is not a streak counter. It is a directed graph of verified invariants, adaptive diagnostics, and deliberate depth."
            highlightWords={["directed", "graph", "verified", "adaptive"]}
          />
        </div>
      </section>

      {/* Featured Curriculum Tracks */}
      <RevealSection className="relative z-10 mt-24 space-y-6">
        <div className="flex flex-col gap-2 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-caption text-accent-primary">
              Curriculum tracks
            </p>
            <h2 className="mt-1 text-h2 text-foreground">
              Structured paths to start practicing
            </h2>
          </div>
          <Link
            href="/assessments"
            className="inline-flex items-center gap-1 font-mono text-caption text-muted-foreground transition-colors hover:text-foreground"
          >
            Browse all assessments
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.6} />
          </Link>
        </div>

        <motion.div
          variants={STAGGER_CONTAINER}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.08 }}
          className="grid gap-4 md:grid-cols-3"
        >
          {CURRICULUM_TRACKS.map((track) => (
            <motion.div
              key={track.slug}
              variants={{
                hidden: { opacity: 0, y: 32, scale: 0.96 },
                visible: {
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  transition: { duration: 0.5, ease: DRAW_EASE },
                },
              }}
            >
              <TiltCard3D onCardClick={triggerWarp}>
                <Link href={track.href} className="group block h-full">
                  <Card
                    interactive
                    spotlight
                    className="flex h-full flex-col justify-between p-5"
                  >
                    <div>
                      <div className="mb-3 flex items-center justify-between">
                        <Badge variant="default" className="font-mono">
                          {track.difficulty}
                        </Badge>
                        <span className="flex items-center gap-1 font-mono text-[11px] text-muted-foreground tabular-nums">
                          <NumberTicker value={track.concepts} /> concepts
                        </span>
                      </div>
                      <h3 className="text-h3 font-medium text-foreground transition-colors group-hover:text-accent-primary">
                        {track.title}
                      </h3>
                      <p className="mt-2 line-clamp-2 text-caption text-muted-foreground">
                        {track.focus}
                      </p>
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-border pt-3">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
                        <span className="h-1.5 w-1.5 rounded-full bg-accent-primary" />
                        Ready
                      </span>
                      <span className="inline-flex items-center gap-1 text-caption font-medium text-foreground transition-transform duration-150 group-hover:translate-x-0.5">
                        Start track
                        <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
                      </span>
                    </div>
                  </Card>
                </Link>
              </TiltCard3D>
            </motion.div>
          ))}
        </motion.div>
      </RevealSection>

      {/* Core Architecture Features */}
      <RevealSection className="relative z-10 mt-24 space-y-8">
        <div className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-caption text-accent-primary">
              System architecture
            </p>
            <h2 className="mt-1 text-h1 text-foreground">
              Built for deliberate technical study
            </h2>
          </div>
          <p className="max-w-md text-body text-muted-foreground">
            Clear explanations, adaptive diagnostics, and a live model of what
            you have mastered.
          </p>
        </div>

        <motion.div
          variants={STAGGER_CONTAINER}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.08 }}
          className="grid gap-4 sm:grid-cols-2"
        >
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={feature.title}
                variants={{
                  hidden: { opacity: 0, y: 32, scale: 0.96 },
                  visible: {
                    opacity: 1,
                    y: 0,
                    scale: 1,
                    transition: { duration: 0.5, ease: DRAW_EASE },
                  },
                }}
                className="h-full"
              >
                <TiltCard3D onCardClick={triggerWarp}>
                  <Card interactive spotlight className="flex h-full flex-col justify-between">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div className="flex h-9 w-9 items-center justify-center rounded-md border border-border-strong bg-surface-elevated text-muted-foreground transition-colors duration-150 group-hover:border-accent-primary/40 group-hover:text-accent-primary">
                          <Icon className="h-4 w-4" strokeWidth={1.6} />
                        </div>
                        <Badge variant="outline" className="font-mono">
                          {feature.tag}
                        </Badge>
                      </div>
                      <CardTitle className="pt-3">{feature.title}</CardTitle>
                      <CardDescription className="text-caption leading-relaxed">
                        {feature.description}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="pt-1">
                      <div className="rounded-md border border-border bg-background/60 px-3 py-2 font-mono text-[11px] text-muted-foreground">
                        {feature.meta}
                      </div>
                    </CardContent>
                  </Card>
                </TiltCard3D>
              </motion.div>
            );
          })}
        </motion.div>
      </RevealSection>

      {/* Sequential Workflow */}
      <RevealSection className="relative z-10 mt-24 space-y-8">
        <div className="flex flex-col gap-2 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-caption text-accent-secondary">
              Study loop
            </p>
            <h2 className="mt-1 text-h1 text-foreground">
              Four steps from gap to mastery
            </h2>
          </div>
          <p className="font-mono text-caption text-muted-foreground">
            Inspect each stage
          </p>
        </div>

        <div className="overflow-hidden rounded-xl border border-border bg-surface/90 backdrop-blur-sm">
          <Accordion type="single" collapsible className="grid lg:grid-cols-4">
            {STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <AccordionItem
                  key={item.step}
                  value={`step-${item.step}`}
                  className="border-b border-border last:border-b-0 lg:border-b-0 lg:border-r lg:last:border-r-0"
                >
                  <AccordionTrigger className="min-h-28 px-5 py-5 no-underline transition-colors hover:bg-surface-elevated/60 hover:no-underline [&[data-state=open]>svg]:text-accent-primary">
                    <div className="flex items-center gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border-strong bg-surface-elevated text-muted-foreground">
                        <Icon className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                      </span>
                      <span className="text-left">
                        <span className="block font-mono text-[11px] text-accent-primary tabular-nums">
                          {item.step}
                        </span>
                        <span className="mt-0.5 block text-h3 font-medium text-foreground">
                          {item.title}
                        </span>
                      </span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="px-5 pb-5 pt-0 leading-relaxed text-muted-foreground">
                    {item.description}
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        </div>
      </RevealSection>

      {/* Footer CTA */}
      <RevealSection className="relative z-10 mt-20">
        <TiltCard3D onCardClick={triggerWarp}>
          <div className="instrument-panel relative flex flex-col items-start justify-between gap-6 overflow-hidden rounded-xl p-8 sm:flex-row sm:items-center sm:p-10">
            <BorderBeam size={110} duration={7} delay={0.4} />
            <div className="max-w-xl space-y-2">
              <p className="font-mono text-caption text-accent-primary">
                Ready to begin
              </p>
              <h2 className="text-h1 text-foreground">
                Map your current understanding
              </h2>
              <p className="text-body text-muted-foreground">
                Open your dashboard to pick a track, run a diagnostic, and see
                your prerequisite graph take shape.
              </p>
            </div>
            <Button variant="primary" size="lg" asChild>
              <Link href="/dashboard">
                Start learning
                <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
              </Link>
            </Button>
          </div>
        </TiltCard3D>
      </RevealSection>
    </main>
  );
}
