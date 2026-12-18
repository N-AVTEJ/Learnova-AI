"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  BookOpen,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  Network,
  TrendingUp,
  X,
} from "lucide-react";
import {
  Badge,
  BorderBeam,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ProgressBar,
  ProgressRing,
} from "@/components/ui";
import {
  AnimatedNumber,
  PageContent,
  ContentGrid,
  ContentGridItem,
  RevealSection,
} from "@/components/shared/page-transition";
import { TACTILE_SPRING } from "@/lib/motion";

export interface DashboardCourseItem {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  difficulty: string;
  conceptCount: number;
  masteryPercent: number;
}

export interface WeeklyActivityPoint {
  day: string;
  assessments: number;
  avgScore: number;
}

export interface RecentPerformanceItem {
  id: string;
  assessmentTitle: string;
  assessmentType: string;
  score: number;
  passed: boolean;
  completedAt: string;
}

export interface RecommendedLessonItem {
  conceptId: string;
  conceptTitle: string;
  courseTitle: string;
  summary: string | null;
  masteryScore: number;
}

export interface DashboardClientProps {
  userEmail: string;
  loadError?: string | null;
  overallMastery: number;
  streakDays: number;
  completedCount: number;
  masteredConceptsCount: number;
  totalConceptsCount: number;
  courses: DashboardCourseItem[];
  weeklyActivity: WeeklyActivityPoint[];
  recentPerformance: RecentPerformanceItem[];
  recommendedLessons: RecommendedLessonItem[];
}

export function DashboardClient({
  userEmail,
  loadError,
  overallMastery,
  streakDays,
  completedCount,
  masteredConceptsCount,
  totalConceptsCount,
  courses,
  weeklyActivity,
  recentPerformance,
  recommendedLessons,
}: DashboardClientProps) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<DashboardCourseItem | null>(
    null
  );
  const [animateCharts, setAnimateCharts] = useState(true);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!selectedCourse) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedCourse(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedCourse]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <PageContent>
        {/* Header */}
        <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-mono text-caption text-accent-primary">Overview</p>
            <h1 className="mt-1 text-h1 text-foreground">
              Learning workspace
            </h1>
            <p className="mt-0.5 font-mono text-caption text-muted-foreground">
              {userEmail}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/analytics">
                <TrendingUp className="h-4 w-4" />
                Analytics
              </Link>
            </Button>
            <Button variant="secondary" size="sm" asChild>
              <Link href="/tutor">
                <Bot className="h-4 w-4" />
                Ask your tutor
              </Link>
            </Button>
            <Button variant="primary" size="sm" asChild>
              <Link href="/assessments">
                <ClipboardCheck className="h-4 w-4" />
                Take Assessment
              </Link>
            </Button>
          </div>
        </div>

        {/* Error Banner or Summary Metrics */}
        {loadError ? (
          <Card variant="glass" className="mt-8" role="alert">
            <CardContent className="flex flex-col items-center justify-center gap-3 p-8 text-center">
              <AlertTriangle className="h-8 w-8 text-status-danger" />
              <div className="space-y-1">
                <p className="text-h3 text-foreground">
                  Unable to load learning overview
                </p>
                <p className="text-body text-muted-foreground">{loadError}</p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => router.refresh()}
              >
                Try again
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
        <ContentGrid className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <ContentGridItem>
            <Card variant="elevated" interactive spotlight className="h-full">
              <BorderBeam size={80} duration={7} delay={0.3} />
              <CardContent className="flex items-center gap-4 p-6">
                <ProgressRing value={overallMastery} size={68} strokeWidth={6} />
                <div>
                  <p className="text-caption text-muted-foreground">
                    Overall Mastery
                  </p>
                  <p className="font-mono text-h2 text-foreground">
                    <AnimatedNumber value={overallMastery} suffix="%" />
                  </p>
                  <p className="text-caption text-muted-foreground">
                    <span className="font-mono text-foreground/80">
                      {masteredConceptsCount}/{totalConceptsCount}
                    </span>{" "}
                    concepts mastered
                  </p>
                </div>
              </CardContent>
            </Card>
          </ContentGridItem>

          <ContentGridItem>
            <Card variant="glass" interactive spotlight className="h-full">
              <CardContent className="flex items-center justify-between p-6">
                <div>
                  <p className="text-caption text-muted-foreground">
                    Active Streak
                  </p>
                  <p className="mt-1 font-mono text-h1 text-foreground">
                    <AnimatedNumber value={streakDays} />{" "}
                    <span className="font-sans text-h3 font-normal text-muted-foreground">
                      {streakDays === 1 ? "day" : "days"}
                    </span>
                  </p>
                  <p className="text-caption text-muted-foreground">
                    Consecutive study days
                  </p>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-border-strong bg-surface-elevated">
                  <Flame className="h-6 w-6 text-amber-400" />
                </div>
              </CardContent>
            </Card>
          </ContentGridItem>

          <ContentGridItem>
            <Card interactive spotlight className="h-full">
              <CardContent className="flex items-center justify-between p-6">
                <div>
                  <p className="text-caption text-muted-foreground">
                    Assessments Completed
                  </p>
                  <p className="mt-1 font-mono text-h1 text-foreground">
                    <AnimatedNumber value={completedCount} />
                  </p>
                  <p className="text-caption text-muted-foreground">
                    Recorded evaluations
                  </p>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-border-strong bg-surface-elevated">
                  <CheckCircle2 className="h-6 w-6 text-sky-600" />
                </div>
              </CardContent>
            </Card>
          </ContentGridItem>

          <ContentGridItem>
            <Card interactive spotlight className="h-full">
              <CardContent className="flex items-center justify-between p-6">
                <div>
                  <p className="text-caption text-muted-foreground">
                    Enrolled Courses
                  </p>
                  <p className="mt-1 font-mono text-h1 text-foreground">
                    <AnimatedNumber value={courses.length} />
                  </p>
                  <p className="text-caption text-muted-foreground">
                    Published tracks
                  </p>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-border-strong bg-surface-elevated">
                  <BookOpen className="h-6 w-6 text-blue-400" />
                </div>
              </CardContent>
            </Card>
          </ContentGridItem>
        </ContentGrid>

        {/* Weekly Activity + Recent Performance */}
        <RevealSection className="mt-8 grid gap-6 lg:grid-cols-3">
          <Card variant="glass" className="lg:col-span-2">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Weekly Activity</CardTitle>
                  <CardDescription>
                    Average assessment score over the last 7 days
                  </CardDescription>
                </div>
                <Badge variant="outline" className="font-mono">
                  <TrendingUp className="h-3.5 w-3.5" strokeWidth={1.6} />7 days
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-64 w-full">
                {mounted ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={weeklyActivity}
                      margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="var(--accent-primary)" stopOpacity={0.32} />
                          <stop offset="95%" stopColor="var(--accent-primary)" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="rgba(15, 43, 102, 0.08)"
                      />
                      <XAxis
                        dataKey="day"
                        stroke="#445B82"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        domain={[0, 100]}
                        stroke="#445B82"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "rgba(255, 255, 255, 0.96)",
                          border: "1px solid rgba(15, 43, 102, 0.14)",
                          borderRadius: "0.5rem",
                          color: "#0B1B3A",
                          fontSize: "0.75rem",
                          boxShadow: "0 10px 28px rgba(15, 43, 102, 0.12)",
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="avgScore"
                        name="Avg Score (%)"
                        stroke="var(--accent-primary)"
                        strokeWidth={2}
                        fill="url(#scoreFill)"
                        isAnimationActive={animateCharts && !prefersReducedMotion}
                        animationDuration={750}
                        animationEasing="ease-out"
                        onAnimationEnd={() => setAnimateCharts(false)}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full w-full items-center justify-center rounded-md bg-surface-elevated/40 text-caption text-muted-foreground">
                    Loading chart...
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Performance</CardTitle>
              <CardDescription>
                Latest assessment evaluations
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {recentPerformance.length === 0 ? (
                <div className="rounded-md border border-border bg-surface-elevated p-4 text-center space-y-2">
                  <p className="text-body text-muted-foreground">
                    No assessments completed yet.
                  </p>
                  <Button variant="secondary" size="sm" asChild>
                    <Link href="/assessments">Start first quiz</Link>
                  </Button>
                </div>
              ) : (
                recentPerformance.map((item) => (
                  <motion.div
                    key={item.id}
                    whileHover={prefersReducedMotion ? undefined : { x: 2 }}
                    transition={TACTILE_SPRING}
                    className="flex items-center justify-between gap-3 rounded-md border border-border bg-surface-elevated p-3 transition-colors hover:border-border-strong"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-body font-medium text-foreground">
                        {item.assessmentTitle}
                      </p>
                      <p className="font-mono text-[11px] text-muted-foreground">
                        {new Date(item.completedAt).toLocaleDateString()} ·{" "}
                        {item.assessmentType}
                      </p>
                    </div>
                    <Badge
                      variant={item.passed ? "success" : "warning"}
                      className="font-mono"
                    >
                      {Math.round(item.score)}%
                    </Badge>
                  </motion.div>
                ))
              )}
            </CardContent>
          </Card>
        </RevealSection>

        {/* Current Courses + Recommended Lessons */}
        <RevealSection className="mt-8 grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Current Courses</CardTitle>
              <CardDescription>
                Your progress across published knowledge tracks
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {courses.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border-strong bg-surface-elevated/40 p-6 text-center space-y-4">
                  <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-accent-violet/10 border border-accent-violet/20">
                    <BookOpen className="h-5 w-5 text-accent-violet" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-body font-semibold text-foreground">Curated Engineering Tracks Ready</h4>
                    <p className="text-caption text-muted-foreground max-w-sm mx-auto">
                      Choose a calibrated path below to seed your diagnostic learning twin.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-3 text-left sm:grid-cols-2">
                    <Link
                      href="/assessments?course=dsa-foundations"
                      className="group rounded-lg border border-border bg-surface p-3.5 transition-colors hover:border-border-strong"
                    >
                      <div className="flex items-center justify-between text-caption font-semibold text-foreground">
                        <span>Data Structures</span>
                        <Badge variant="accent" className="font-mono text-[10px]">Intermediate</Badge>
                      </div>
                      <p className="mt-1 text-[11px] text-muted-foreground">4 prerequisite-mapped concepts</p>
                      <span className="mt-2 inline-flex items-center gap-1 font-mono text-[11px] text-accent-primary transition-transform group-hover:translate-x-0.5">
                        Start diagnostic
                      </span>
                    </Link>
                    <Link
                      href="/assessments?course=python-fastapi"
                      className="group rounded-lg border border-border bg-surface p-3.5 transition-colors hover:border-border-strong"
                    >
                      <div className="flex items-center justify-between text-caption font-semibold text-foreground">
                        <span>FastAPI Engineering</span>
                        <Badge variant="success" className="font-mono text-[10px]">Beginner</Badge>
                      </div>
                      <p className="mt-1 text-[11px] text-muted-foreground">Type hints, schemas & DI</p>
                      <span className="mt-2 inline-flex items-center gap-1 font-mono text-[11px] text-accent-secondary transition-transform group-hover:translate-x-0.5">
                        Start diagnostic
                      </span>
                    </Link>
                  </div>
                </div>
              ) : (
                courses.map((course) => (
                  <motion.div
                    key={course.id}
                    layoutId={
                      selectedCourse?.id === course.id
                        ? undefined
                        : `course-card-${course.id}`
                    }
                    whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                    transition={TACTILE_SPRING}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedCourse(course)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedCourse(course);
                      }
                    }}
                    className="cursor-pointer space-y-3 rounded-md border border-border bg-surface-elevated p-4 transition-colors hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary/60"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h4 className="text-h3 text-foreground">
                          {course.title}
                        </h4>
                        {course.description ? (
                          <p className="mt-1 text-caption text-muted-foreground line-clamp-2">
                            {course.description}
                          </p>
                        ) : null}
                      </div>
                      <Badge variant="outline" className="capitalize shrink-0">
                        {course.difficulty}
                      </Badge>
                    </div>
                    <ProgressBar value={course.masteryPercent} showLabel />
                    <div className="flex items-center justify-between text-caption text-muted-foreground">
                      <span>{course.conceptCount} concepts</span>
                      <Link
                        href="/assessments"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 rounded text-accent-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary/60"
                      >
                        Practice
                      </Link>
                    </div>
                  </motion.div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Recommended Lessons</CardTitle>
                  <CardDescription>
                    Lowest-mastery concepts to focus on next
                  </CardDescription>
                </div>
                <TrendingUp className="h-4 w-4 text-accent-primary" strokeWidth={1.6} />
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {recommendedLessons.length === 0 ? (
                <div className="space-y-3 rounded-xl border border-dashed border-border-strong bg-surface-elevated/40 p-6 text-center">
                  <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg border border-border-strong bg-surface-elevated">
                    <Bot className="h-5 w-5 text-accent-primary" strokeWidth={1.6} />
                  </div>
                  <h4 className="text-body font-semibold text-foreground">No diagnostics recorded yet</h4>
                  <p className="mx-auto max-w-sm text-caption text-muted-foreground">
                    Complete a diagnostic assessment or ask the tutor a question to populate concept recommendations.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <Button variant="secondary" size="sm" asChild>
                      <Link href="/tutor?topic=Arrays+and+Hash+Maps">
                        <Bot className="mr-1 h-3.5 w-3.5 text-accent-primary" strokeWidth={1.6} />
                        Ask tutor
                      </Link>
                    </Button>
                    <Button variant="primary" size="sm" asChild>
                      <Link href="/assessments">
                        <ClipboardCheck className="mr-1 h-3.5 w-3.5" strokeWidth={1.6} />
                        Take diagnostic
                      </Link>
                    </Button>
                  </div>
                </div>
              ) : (
                recommendedLessons.map((lesson) => (
                  <motion.div
                    key={lesson.conceptId}
                    whileHover={prefersReducedMotion ? undefined : { x: 2 }}
                    transition={TACTILE_SPRING}
                    className="flex flex-col gap-3 rounded-md border border-border bg-surface-elevated p-4 transition-colors hover:border-border-strong sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-body font-medium text-foreground">
                          {lesson.conceptTitle}
                        </p>
                        <Badge
                          variant={
                            lesson.masteryScore >= 80
                              ? "success"
                              : lesson.masteryScore > 0
                              ? "accent"
                              : "outline"
                          }
                        >
                          {Math.round(lesson.masteryScore)}%
                        </Badge>
                      </div>
                      <p className="text-caption text-muted-foreground">
                        {lesson.courseTitle}
                        {lesson.summary ? ` · ${lesson.summary}` : ""}
                      </p>
                    </div>
                    <Button variant="secondary" size="sm" asChild className="shrink-0">
                      <Link
                        href={`/tutor?topic=${encodeURIComponent(
                          lesson.conceptTitle
                        )}`}
                      >
                        Study with AI
                      </Link>
                    </Button>
                  </motion.div>
                ))
              )}
            </CardContent>
          </Card>
        </RevealSection>
          </>
        )}
      </PageContent>

      {/* Shared layoutId Course Detail View */}
      <AnimatePresence>
        {selectedCourse ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedCourse(null)}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            />
            <motion.div
              layoutId={`course-card-${selectedCourse.id}`}
              role="dialog"
              aria-modal="true"
              aria-labelledby={`course-detail-title-${selectedCourse.id}`}
              className="relative z-10 w-full max-w-lg rounded-xl glass-panel p-6 space-y-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <Badge variant="outline" className="capitalize">
                    {selectedCourse.difficulty}
                  </Badge>
                  <h2
                    id={`course-detail-title-${selectedCourse.id}`}
                    className="text-h2 text-foreground"
                  >
                    {selectedCourse.title}
                  </h2>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Close course details"
                  onClick={() => setSelectedCourse(null)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <p className="text-body text-muted-foreground">
                {selectedCourse.description ||
                  "Structured knowledge track decomposed into atomic concepts and prerequisite edges."}
              </p>

              <div className="rounded-lg border border-border bg-surface/70 p-4 space-y-3">
                <div className="flex items-center justify-between text-caption text-muted-foreground">
                  <span>Track Mastery</span>
                  <span className="font-semibold text-foreground tabular-nums">
                    {selectedCourse.conceptCount} concepts
                  </span>
                </div>
                <ProgressBar value={selectedCourse.masteryPercent} showLabel />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                <Button variant="secondary" size="sm" asChild>
                  <Link href="/knowledge-graph">
                    <Network className="h-4 w-4" />
                    Learning Twin
                  </Link>
                </Button>
                <Button variant="secondary" size="sm" asChild>
                  <Link
                    href={`/tutor?topic=${encodeURIComponent(selectedCourse.title)}`}
                  >
                    <Bot className="h-4 w-4" />
                    AI Tutor
                  </Link>
                </Button>
                <Button variant="primary" size="sm" asChild>
                  <Link href="/assessments">
                    <ClipboardCheck className="h-4 w-4" />
                    Take Assessment
                  </Link>
                </Button>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </main>
  );
}
