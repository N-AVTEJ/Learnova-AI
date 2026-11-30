"use client";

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
  Sparkles,
  Target,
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
} from "@/components/ui";
import { KnowledgeGraphPreview } from "@/components/landing/knowledge-graph-preview";
import {
  MotionReveal,
  StaggerGrid,
  StaggerItem,
} from "@/components/shared/page-transition";
import { SNAPPY_SPRING } from "@/lib/motion";

const CURRICULUM_TRACKS = [
  {
    slug: "dsa-foundations",
    title: "Data Structures & Algorithms",
    difficulty: "Intermediate",
    concepts: 4,
    focus: "Arrays, Recursion, Binary Trees & Graph Traversals",
    href: "/assessments?course=dsa-foundations",
    color: "from-accent-violet/15 to-accent-blue/10",
    border: "hover:border-accent-violet/40",
  },
  {
    slug: "python-fastapi",
    title: "Python & FastAPI Engineering",
    difficulty: "Beginner",
    concepts: 3,
    focus: "Type Hints, Pydantic V2 Schemas, Dependency Injection",
    href: "/assessments?course=python-fastapi",
    color: "from-accent-blue/15 to-emerald-500/10",
    border: "hover:border-accent-blue/40",
  },
  {
    slug: "system-design",
    title: "Distributed Systems & Telemetry",
    difficulty: "Advanced",
    concepts: 5,
    focus: "Event-Driven Queues, CAP Theorem, Cache Coherence",
    href: "/tutor?topic=Distributed+Systems",
    color: "from-emerald-500/15 to-amber-500/10",
    border: "hover:border-emerald-500/40",
  },
];

const FEATURES = [
  {
    icon: GitBranch,
    iconColor: "text-accent-violet",
    badge: "Connected ideas",
    badgeVariant: "outline" as const,
    title: "See how ideas fit together",
    description:
      "Follow the connections between concepts, spot what to learn next, and build on the foundations you already have.",
  },
  {
    icon: BrainCircuit,
    iconColor: "text-accent-blue",
    badge: "Made for you",
    badgeVariant: "accent" as const,
    title: "A plan that moves with you",
    description:
      "Your progress shapes what comes next, so you can spend time where it makes the biggest difference.",
  },
  {
    icon: Bot,
    iconColor: "text-emerald-300",
    badge: "On-demand help",
    badgeVariant: "success" as const,
    title: "A tutor when you need one",
    description:
      "Ask questions in plain language and get a patient, context-aware explanation with examples you can work through.",
  },
  {
    icon: ClipboardCheck,
    iconColor: "text-amber-300",
    badge: "Practice",
    badgeVariant: "warning" as const,
    title: "Practice that meets your level",
    description:
      "Short check-ins help you test what you know and find the next challenge at just the right level.",
  },
];

const STEPS = [
  {
    step: "01",
    icon: Layers,
    title: "Choose a direction",
    description:
      "Start with a subject that matters to you and get a clear picture of the ideas ahead.",
  },
  {
    step: "02",
    icon: Bot,
    title: "Explore with a tutor",
    description:
      "Ask the questions that come up as you learn, and take the time to understand the details.",
  },
  {
    step: "03",
    icon: Target,
    title: "Try what you know",
    description:
      "Practice brings your knowledge to life and helps reveal what is ready to stick.",
  },
  {
    step: "04",
    icon: TrendingUp,
    title: "Keep building",
    description:
      "See how far you have come, then keep moving forward at your own pace.",
  },
];

export function LandingClient() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <main className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20">
      {/* Architectural Grid Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[640px] bg-grid-masked"
      />

      {/* A quiet signal that the learning space is ready */}
      <MotionReveal className="mb-12 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface/75 px-4 py-3 font-mono text-[11px] backdrop-blur-md shadow-sm sm:mb-16">
        <div className="flex items-center gap-3">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          </span>
          <span className="text-foreground font-semibold">Your learning space is ready</span>
          <span className="text-muted-foreground hidden sm:inline">·</span>
          <span className="text-muted-foreground hidden sm:inline">A little progress, every day</span>
        </div>
        <div className="flex items-center gap-4 text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <GitBranch className="h-3 w-3 text-accent-violet" />
            <span>Ideas, connected</span>
          </span>
          <span className="flex items-center gap-1.5">
            <BrainCircuit className="h-3 w-3 text-accent-blue" />
            <span>Progress that is yours</span>
          </span>
        </div>
      </MotionReveal>

      {/* Hero: Asymmetric Engineering Split */}
      <section className="grid items-center gap-10 lg:grid-cols-12 lg:gap-8">
        <StaggerGrid stagger={0.06} className="space-y-6 lg:col-span-5">
          <StaggerItem>
            <div className="inline-flex items-center gap-2 rounded-full border border-accent-violet/30 bg-accent-violet/10 px-3 py-1 font-mono text-[11px] text-accent-violet">
              <Sparkles className="h-3 w-3 text-accent-violet" />
              <span>A calmer way to learn</span>
            </div>
          </StaggerItem>

          <StaggerItem>
            <h1 className="text-h1 sm:text-[2.85rem] sm:leading-[1.08] tracking-tight text-foreground font-bold">
              Build real understanding, <span className="gradient-text">one idea at a time.</span>
            </h1>
          </StaggerItem>

          <StaggerItem>
            <p className="max-w-lg text-body text-muted-foreground leading-relaxed">
              Tough subjects feel easier when the next step is clear. Learnova brings your lessons, practice, and progress together in one thoughtful space.
            </p>
          </StaggerItem>

          <StaggerItem>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <motion.div whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Button variant="primary" size="lg" asChild className="shadow-glow">
                  <Link href="/dashboard">
                    Start learning
                    <ArrowRight className="h-4 w-4 ml-1" />
                  </Link>
                </Button>
              </motion.div>
              <Button variant="secondary" size="lg" asChild>
                <Link href="/knowledge-graph">See your learning map</Link>
              </Button>
            </div>
          </StaggerItem>

          <StaggerItem>
            <div className="grid grid-cols-3 gap-4 border-t border-border pt-5 font-mono">
              <div>
                <p className="text-h3 text-foreground tabular-nums font-bold">One</p>
                <p className="text-[11px] text-muted-foreground">idea at a time</p>
              </div>
              <div>
                <p className="text-h3 text-foreground tabular-nums font-bold">Your</p>
                <p className="text-[11px] text-muted-foreground">pace, always</p>
              </div>
              <div>
                <p className="text-h3 text-foreground tabular-nums font-bold">Real</p>
                <p className="text-[11px] text-muted-foreground">progress that lasts</p>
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
              <p className="font-mono text-caption text-accent-violet uppercase tracking-wider">
                Find your next subject
              </p>
              <h2 className="mt-1 text-h2 text-foreground font-bold">
                Learning paths to get you started
              </h2>
            </div>
            <Link
              href="/assessments"
              className="inline-flex items-center gap-1.5 font-mono text-caption text-accent-blue hover:underline underline-offset-4"
            >
              Browse all practice <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </MotionReveal>

        <StaggerGrid inView stagger={0.08} className="grid gap-4 md:grid-cols-3">
          {CURRICULUM_TRACKS.map((track) => (
            <StaggerItem key={track.slug}>
              <Link href={track.href} className="block group h-full">
                <Card
                  variant="glass"
                  className={`h-full bg-gradient-to-br p-5 transition-all duration-200 border-border group-hover:shadow-glow group-hover:-translate-y-1 ${track.color} ${track.border}`}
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
                      <Zap className="h-3 w-3" /> Ready to explore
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
              <p className="font-mono text-caption text-accent-violet uppercase tracking-wider">
                A little help goes a long way
              </p>
              <h2 className="mt-1 text-h1 text-foreground font-bold">
                A better way to make progress
              </h2>
            </div>
            <p className="max-w-md text-body text-muted-foreground">
              Clear explanations, useful practice, and a view of how far you have come.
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
                    <p className="rounded-md border border-border bg-surface-elevated/50 px-3 py-2 font-mono text-[11px] text-muted-foreground">
                      {[
                        "Foundations lead to new ideas",
                        "A next step that fits",
                        "Answers with useful examples",
                        "Practice at your own pace",
                      ][index]}
                    </p>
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
              <p className="font-mono text-caption text-accent-blue uppercase tracking-wider">
                Make learning a habit
              </p>
              <h2 className="mt-1 text-h1 text-foreground font-bold">
                Small steps add up
              </h2>
            </div>
            <p className="font-mono text-caption text-muted-foreground">
              A simple path from curious to confident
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
                      <span className="font-mono text-caption font-bold text-accent-violet">
                        STEP {item.step}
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
              <div className="inline-flex items-center gap-2 font-mono text-caption text-accent-violet">
                <Sparkles className="h-4 w-4" />
                <span>Ready when you are</span>
              </div>
              <h2 className="text-h1 text-foreground font-bold">
                Make room for a little more understanding.
              </h2>
              <p className="text-body text-muted-foreground">
                Choose a path, explore at your pace, and see your progress take shape.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <motion.div whileHover={prefersReducedMotion ? undefined : { scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Button variant="primary" size="lg" asChild className="shadow-glow">
                  <Link href="/dashboard">
                    Start learning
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
