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

      {/* Hero */}
      <StaggerGrid stagger={0.07} className="mx-auto max-w-3xl text-center space-y-6">
        <StaggerItem>
          <Badge variant="accent" className="font-mono">
            Adaptive Mastery Platform
          </Badge>
        </StaggerItem>

        <StaggerItem>
          <h1 className="text-h1 sm:text-display text-foreground">
            Master complex subjects through{" "}
            <span className="gradient-text">structured intelligence</span>
          </h1>
        </StaggerItem>

        <StaggerItem>
          <p className="mx-auto max-w-2xl text-body text-muted-foreground">
            Learnova AI maps every concept into a live dependency graph, pairs you
            with a Gemini-powered tutor, and adapts your learning path through
            verified assessments.
          </p>
        </StaggerItem>

        <StaggerItem>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Button variant="primary" size="lg" asChild>
              <Link href="/dashboard">
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button variant="secondary" size="lg" asChild>
              <Link href="/knowledge-graph">Explore Learning Twin</Link>
            </Button>
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 pt-2 font-mono text-[11px] text-muted-foreground">
            <span>DAG Prerequisite Engine</span>
            <span className="text-border-strong">·</span>
            <span>Recency-Weighted Mastery</span>
            <span className="text-border-strong">·</span>
            <span>Streaming Gemini Tutor</span>
          </div>
        </StaggerItem>
      </StaggerGrid>

      {/* Animated Knowledge Graph Preview */}
      <MotionReveal delay={0.18} className="mt-14 sm:mt-16">
        <KnowledgeGraphPreview />
      </MotionReveal>

      {/* Feature Showcase */}
      <section className="mt-20 space-y-8">
        <MotionReveal>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <Badge variant="outline" className="font-mono">
                Platform Capabilities
              </Badge>
              <h2 className="mt-2 text-h1 text-foreground">
                Built for deep comprehension
              </h2>
            </div>
            <p className="max-w-md text-body text-muted-foreground">
              Every workflow connects back to your concept mastery state—no
              guesswork, no generic checklists.
            </p>
          </div>
        </MotionReveal>

        <StaggerGrid inView stagger={0.06} className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <StaggerItem key={feature.title} className="h-full">
                <Card
                  variant={index < 2 ? "glass" : "default"}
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
                      <span className="font-mono text-[11px] text-muted-foreground">
                        Synced with SQLite telemetry
                      </span>
                    )}
                  </CardContent>
                </Card>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </section>

      {/* How It Works */}
      <section className="mt-20 space-y-8">
        <MotionReveal>
          <div className="text-center space-y-2">
            <Badge variant="accent" className="font-mono">
              How It Works
            </Badge>
            <h2 className="text-h1 text-foreground">
              From curiosity to verified mastery
            </h2>
          </div>
        </MotionReveal>

        <StaggerGrid inView stagger={0.06} className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <StaggerItem key={item.step} className="h-full">
                <Card variant="elevated" interactive className="h-full">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-h2 font-bold gradient-text">
                        {item.step}
                      </span>
                      <Icon className="h-5 w-5 text-muted-foreground transition-colors group-hover:text-foreground" />
                    </div>
                    <CardTitle className="pt-1">{item.title}</CardTitle>
                    <CardDescription>{item.description}</CardDescription>
                  </CardHeader>
                </Card>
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
