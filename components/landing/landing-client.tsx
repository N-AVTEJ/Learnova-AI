"use client";

import Link from "next/link";
import {
  ArrowRight,
  Bot,
  BrainCircuit,
  ClipboardCheck,
  GitBranch,
  Layers,
  Sparkles,
  Target,
  TrendingUp,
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

const FEATURES = [
  {
    icon: GitBranch,
    iconColor: "text-purple-400",
    badge: "Knowledge Graph",
    badgeVariant: "outline" as const,
    title: "Prerequisite Mapping",
    description:
      "Every course is modeled as a directed concept graph so you master foundational ideas before tackling advanced topics.",
  },
  {
    icon: BrainCircuit,
    iconColor: "text-blue-400",
    badge: "Adaptive",
    badgeVariant: "accent" as const,
    title: "Recency-Weighted Mastery",
    description:
      "Deterministic mastery scoring tracks accuracy and recency per concept, surfacing exactly what needs reinforcement.",
  },
  {
    icon: Bot,
    iconColor: "text-emerald-400",
    badge: "Gemini Tutor",
    badgeVariant: "success" as const,
    title: "AI Tutor Workspace",
    description:
      "Ask questions with syntax-highlighted code explanations and generate targeted practice questions on demand.",
  },
  {
    icon: ClipboardCheck,
    iconColor: "text-amber-400",
    badge: "Evaluated",
    badgeVariant: "warning" as const,
    title: "Diagnostic Assessments",
    description:
      "Combine multiple-choice and code challenges with instant feedback and AI-assisted evaluation that updates your mastery.",
  },
];

const STEPS = [
  {
    step: "01",
    icon: Layers,
    title: "Pick a structured course",
    description:
      "Start with a curated curriculum decomposed into atomic concepts and clear prerequisite edges.",
  },
  {
    step: "02",
    icon: Bot,
    title: "Learn with the AI Tutor",
    description:
      "Explore concepts interactively, inspect runnable code blocks, and drill with generated practice cards.",
  },
  {
    step: "03",
    icon: Target,
    title: "Prove mastery in assessments",
    description:
      "Complete MCQ and code evaluations with instant feedback and Gemini-powered grading.",
  },
  {
    step: "04",
    icon: TrendingUp,
    title: "Watch your graph light up",
    description:
      "Every submission updates your concept mastery scores and recommends your highest-leverage next lesson.",
  },
];

export function LandingClient() {
  return (
    <main className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
      {/* Architectural Grid Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px] bg-grid-masked"
      />

      {/* Hero: Asymmetric Engineering Split */}
      <section className="grid items-center gap-10 lg:grid-cols-12 lg:gap-8">
        <StaggerGrid stagger={0.06} className="space-y-6 lg:col-span-5">
          <StaggerItem>
            <div className="inline-flex items-center gap-2 rounded-full border border-border-strong bg-surface-elevated/80 px-3 py-1 font-mono text-[11px] text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Adaptive Mastery Engine v2
            </div>
          </StaggerItem>

          <StaggerItem>
            <h1 className="text-h1 sm:text-[2.75rem] sm:leading-[1.08] tracking-tight text-foreground">
              Master complex subjects through structured intelligence
            </h1>
          </StaggerItem>

          <StaggerItem>
            <p className="max-w-lg text-body text-muted-foreground">
              Learnova AI models every curriculum as a directed prerequisite graph, pairs you with a streaming Gemini tutor, and calibrates difficulty in real time from your assessment telemetry.
            </p>
          </StaggerItem>

          <StaggerItem>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button variant="primary" size="lg" asChild>
                <Link href="/dashboard">
                  Open Workspace
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button variant="secondary" size="lg" asChild>
                <Link href="/knowledge-graph">Inspect Learning Twin</Link>
              </Button>
            </div>
          </StaggerItem>

          <StaggerItem>
            <div className="grid grid-cols-3 gap-4 border-t border-border pt-5 font-mono">
              <div>
                <p className="text-h3 text-foreground tabular-nums">35</p>
                <p className="text-[11px] text-muted-foreground">Graph concepts</p>
              </div>
              <div>
                <p className="text-h3 text-foreground tabular-nums">L1–L5</p>
                <p className="text-[11px] text-muted-foreground">Adaptive scale</p>
              </div>
              <div>
                <p className="text-h3 text-foreground tabular-nums">SSE</p>
                <p className="text-[11px] text-muted-foreground">Live tutor stream</p>
              </div>
            </div>
          </StaggerItem>
        </StaggerGrid>

        <MotionReveal delay={0.14} className="lg:col-span-7">
          <KnowledgeGraphPreview />
        </MotionReveal>
      </section>

      {/* Core Architecture */}
      <section className="mt-24 space-y-8">
        <MotionReveal>
          <div className="flex flex-col gap-3 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-caption text-purple-300">
                Core Architecture
              </p>
              <h2 className="mt-1 text-h1 text-foreground">
                Built for deep comprehension
              </h2>
            </div>
            <p className="max-w-md text-body text-muted-foreground">
              Every workflow writes back to your concept mastery state—no guesswork, no static checklists.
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
                  className="flex h-full flex-col justify-between"
                >
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-md border border-border-strong bg-surface-elevated transition-transform duration-200 group-hover:scale-105">
                        <Icon className={`h-5 w-5 ${feature.iconColor}`} />
                      </div>
                      <Badge variant={feature.badgeVariant}>
                        {feature.badge}
                      </Badge>
                    </div>
                    <CardTitle className="pt-2">{feature.title}</CardTitle>
                    <CardDescription>{feature.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {index === 0 ? (
                      <ProgressBar value={82} showLabel />
                    ) : index === 1 ? (
                      <div className="flex items-center gap-3">
                        <ProgressRing value={88} size={52} strokeWidth={5} />
                        <span className="text-caption text-muted-foreground">
                          Recency-weighted confidence
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between rounded-md border border-border bg-background/50 px-3 py-2 font-mono text-[11px] text-muted-foreground">
                        <span>{index === 2 ? "POST /api/chat (SSE)" : "POST /api/assessments/adaptive"}</span>
                        <span className="text-emerald-400">200 OK</span>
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
              <p className="font-mono text-caption text-blue-300">
                Execution Loop
              </p>
              <h2 className="mt-1 text-h1 text-foreground">
                From curiosity to verified mastery
              </h2>
            </div>
            <p className="font-mono text-caption text-muted-foreground">
              4-stage closed-loop telemetry
            </p>
          </div>
        </MotionReveal>

        <StaggerGrid inView stagger={0.07} className="grid gap-0 divide-y divide-border rounded-xl border border-border bg-surface/70 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <StaggerItem key={item.step} className="h-full">
                <div className="group flex h-full flex-col justify-between p-6 transition-colors hover:bg-surface-elevated/50">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-caption font-semibold text-purple-300">
                        STAGE {item.step}
                      </span>
                      <Icon className="h-4 w-4 text-muted-foreground transition-transform duration-200 group-hover:scale-110 group-hover:text-foreground" />
                    </div>
                    <h3 className="text-h3 text-foreground">{item.title}</h3>
                    <p className="text-body text-muted-foreground">{item.description}</p>
                  </div>
                  <div className="mt-6 h-px w-full bg-gradient-to-r from-accent-violet/40 via-accent-blue/20 to-transparent opacity-60 transition-opacity group-hover:opacity-100" />
                </div>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </section>

      {/* Footer CTA */}
      <MotionReveal className="mt-20">
        <Card variant="glass" interactive className="overflow-hidden">
          <CardContent className="flex flex-col items-start justify-between gap-6 p-8 sm:flex-row sm:items-center sm:p-10">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-2 font-mono text-caption text-purple-300">
                <Sparkles className="h-4 w-4" />
                Ready to map your mastery?
              </div>
              <h2 className="text-h1 text-foreground">
                Start learning with Learnova AI today
              </h2>
              <p className="text-body text-muted-foreground">
                Create your account to access your personalized dashboard, AI tutor
                workspace, and adaptive assessments.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button variant="primary" size="lg" asChild>
                <Link href="/dashboard">
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </MotionReveal>
    </main>
  );
}
