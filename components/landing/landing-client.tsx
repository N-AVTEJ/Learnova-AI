"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Layers, Bot, Target, TrendingUp } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Badge,
  Button,
  WatermelonScrollIsland,
  WatermelonTabs,
} from "@/components/ui";
import { ScrollVideoHero } from "@/components/landing/scroll-video-hero";
import { ScrollScrubText } from "@/components/landing/kinetic-text-reveal";
import { KnowledgeGraphPreview } from "@/components/landing/knowledge-graph-preview";
import { Scroll3DStage } from "@/components/landing/scroll-3d-stage";
import { RevealSection } from "@/components/shared/page-transition";
import { DRAW_EASE } from "@/lib/motion";

const CURRICULUM_TRACKS = [
  {
    id: "dsa-foundations",
    label: "Data Structures",
    title: "Data Structures and Algorithms",
    difficulty: "Intermediate",
    concepts: ["Arrays and Big-O", "Linked Lists", "Stacks and Queues", "Binary Trees", "Sorting Basics"],
    description:
      "Build operational fluency in memory layout, complexity bounds, and recursive tree and graph traversal.",
    href: "/assessments?course=dsa-foundations",
  },
  {
    id: "python-fundamentals",
    label: "Python",
    title: "Python Fundamentals",
    difficulty: "Beginner",
    concepts: ["Variables", "Data Types", "Conditionals", "For Loops", "While Loops", "Functions"],
    description:
      "Establish clean control flow, scoping, and function composition before moving into object-oriented systems.",
    href: "/assessments?course=python-fundamentals",
  },
  {
    id: "web-development",
    label: "Web Engineering",
    title: "Web Development",
    difficulty: "Intermediate",
    concepts: ["HTML Structure", "CSS Layout", "JavaScript Core", "DOM Manipulation", "React State"],
    description:
      "Connect semantic markup, layout cascade, browser DOM mutations, and predictable component state.",
    href: "/assessments?course=web-development",
  },
  {
    id: "sql-databases",
    label: "SQL and Data",
    title: "SQL and Databases",
    difficulty: "Intermediate",
    concepts: ["Tables and Schema", "Filtering Queries", "Relational Joins", "Aggregations", "Indexes"],
    description:
      "Reason cleanly about relational schemas, join cardinality, grouping queries, and read-path indexing.",
    href: "/assessments?course=sql-databases",
  },
];

const STEPS = [
  {
    step: "01",
    icon: Layers,
    title: "Select a curriculum track",
    description:
      "Open a subject and inspect how foundational concepts feed advanced topics before answering a single question.",
  },
  {
    step: "02",
    icon: Bot,
    title: "Clarify gaps with the tutor",
    description:
      "Ask targeted questions in plain language and work through focused code snippets tied to your weakest node.",
  },
  {
    step: "03",
    icon: Target,
    title: "Run an adaptive diagnostic",
    description:
      "Questions step up or down in difficulty based on consecutive answers until your current mastery band settles.",
  },
  {
    step: "04",
    icon: TrendingUp,
    title: "Review updated telemetry",
    description:
      "Every completed session updates your Learning Twin node states and longitudinal score trends automatically.",
  },
];

const ISLAND_SECTIONS = [
  { id: "hero", label: "Video Overview" },
  { id: "curriculum", label: "Curriculum Explorer" },
  { id: "graph", label: "Prerequisite Graph" },
  { id: "workflow", label: "Study Loop" },
  { id: "start", label: "Start Workspace" },
];

export function LandingClient() {
  const [activeTrackId, setActiveTrackId] = useState(CURRICULUM_TRACKS[0].id);
  const activeTrack =
    CURRICULUM_TRACKS.find((t) => t.id === activeTrackId) ?? CURRICULUM_TRACKS[0];

  return (
    <main className="relative w-full">
      {/* 1. Scroll-Driven Computer Video Hero with Frosted Glass & Text Reveal */}
      <ScrollVideoHero />

      {/* Centered content rail capped at 1400px (Hallmark Gate 44d) */}
      <div className="mx-auto max-w-[1400px] px-4 pb-28 sm:px-8 lg:px-14">
        {/* 2. Watermelon UI ContinuousTabs Curriculum Explorer */}
        <section id="curriculum" className="scroll-mt-20 pt-24 lg:pt-32">
          <RevealSection className="space-y-8">
            <div className="flex flex-col gap-5 border-b border-border pb-6 lg:flex-row lg:items-end lg:justify-between">
              <div className="space-y-2">
                <h2 className="text-h1 sm:text-[2.5rem] sm:leading-[1.12] text-foreground">
                  Curriculum built on prerequisite structure
                </h2>
                <p className="max-w-[60ch] text-body text-muted-foreground">
                  Switch across active computer science tracks to inspect the concepts tested in each diagnostic.
                </p>
              </div>
              <WatermelonTabs
                tabs={CURRICULUM_TRACKS.map((t) => ({ id: t.id, label: t.label }))}
                activeId={activeTrackId}
                onChange={setActiveTrackId}
                layoutId="landing-curriculum-tabs"
              />
            </div>

            <div className="glass-panel rounded-2xl p-6 sm:p-8 lg:p-10">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeTrack.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6, transition: { duration: 0.12 } }}
                  transition={{ duration: 0.22, ease: DRAW_EASE }}
                  className="grid gap-8 lg:grid-cols-12 lg:items-center"
                >
                  <div className="space-y-4 lg:col-span-6">
                    <Badge variant="accent">{activeTrack.difficulty}</Badge>
                    <h3 className="text-h1 text-foreground">{activeTrack.title}</h3>
                    <p className="max-w-[58ch] text-body leading-relaxed text-muted-foreground">
                      {activeTrack.description}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <Button variant="primary" size="md" asChild>
                        <Link href={activeTrack.href}>Run track diagnostic</Link>
                      </Button>
                      <Button variant="secondary" size="md" asChild>
                        <Link href="/tutor">Open AI tutor</Link>
                      </Button>
                    </div>
                  </div>

                  <div className="lg:col-span-6">
                    <div className="rounded-xl border border-border bg-white/80 p-5">
                      <p className="mb-3 text-caption font-medium text-muted-foreground">
                        Included concept sequence
                      </p>
                      <ul className="divide-y divide-border">
                        {activeTrack.concepts.map((concept, idx) => (
                          <li
                            key={concept}
                            className="flex items-center justify-between py-2.5 text-body text-foreground"
                          >
                            <span>{concept}</span>
                            <span className="font-mono text-caption text-accent-primary tabular-nums">
                              0{idx + 1}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </RevealSection>
        </section>

        {/* 3. Scroll-Driven 3D Knowledge Graph Preview */}
        <section id="graph" className="scroll-mt-20 pt-28 lg:pt-36">
          <div className="space-y-8">
            <div className="flex flex-col gap-3 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
              <h2 className="text-h1 sm:text-[2.5rem] sm:leading-[1.12] text-foreground">
                Inspect every concept before you practice
              </h2>
              <Link
                href="/knowledge-graph"
                className="text-body font-medium text-accent-primary transition-colors hover:text-accent-secondary"
              >
                Open full Learning Twin
              </Link>
            </div>

            <Scroll3DStage>
              <KnowledgeGraphPreview />
            </Scroll3DStage>
          </div>
        </section>

        {/* 4. Scroll-Scrubbed Editorial Statement */}
        <section className="pt-28 lg:pt-36">
          <div className="glass-panel rounded-2xl p-8 sm:p-12 lg:p-16">
            <ScrollScrubText
              text="Mastery is not guesswork. It is a clear prerequisite graph, adaptive practice calibrated to your answers, and measurable progress over time."
            />
          </div>
        </section>

        {/* 5. Sequential Study Loop */}
        <section id="workflow" className="scroll-mt-20 pt-28 lg:pt-36">
          <RevealSection className="space-y-8">
            <div className="border-b border-border pb-6">
              <h2 className="text-h1 sm:text-[2.5rem] sm:leading-[1.12] text-foreground">
                Four steps from gap to mastery
              </h2>
            </div>

            <div className="glass-panel overflow-hidden rounded-2xl">
              <Accordion type="single" collapsible className="grid lg:grid-cols-4">
                {STEPS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <AccordionItem
                      key={item.step}
                      value={`step-${item.step}`}
                      className="border-b border-border last:border-b-0 lg:border-b-0 lg:border-r lg:last:border-r-0"
                    >
                      <AccordionTrigger className="min-h-28 px-6 py-5 no-underline transition-colors hover:bg-surface-elevated/70 hover:no-underline [&[data-state=open]>svg]:text-accent-primary">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border-strong bg-white text-accent-primary shadow-sm">
                            <Icon className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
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
                      <AccordionContent className="px-6 pb-6 pt-0 leading-relaxed text-muted-foreground">
                        {item.description}
                      </AccordionContent>
                    </AccordionItem>
                  );
                })}
              </Accordion>
            </div>
          </RevealSection>
        </section>

        {/* 6. Closing Action Band */}
        <section id="start" className="scroll-mt-20 pt-24 lg:pt-32">
          <div className="glass-panel flex flex-col items-start justify-between gap-6 rounded-2xl p-8 sm:flex-row sm:items-center sm:p-12">
            <div className="max-w-xl space-y-2">
              <h2 className="text-h1 text-foreground">
                Map your current understanding
              </h2>
              <p className="text-body text-muted-foreground">
                Open your workspace to choose a computer science track, run an adaptive diagnostic, and inspect your mastery graph.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button variant="primary" size="lg" asChild>
                <Link href="/dashboard">Start learning</Link>
              </Button>
              <Button variant="secondary" size="lg" asChild>
                <Link href="/assessments">Browse assessments</Link>
              </Button>
            </div>
          </div>
        </section>
      </div>

      {/* Watermelon UI ScrollIsland floating index */}
      <WatermelonScrollIsland sections={ISLAND_SECTIONS} />
    </main>
  );
}
