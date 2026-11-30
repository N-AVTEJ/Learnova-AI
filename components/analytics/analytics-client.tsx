"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { SNAPPY_SPRING } from "@/lib/motion";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  RefreshCw,
  Sparkles,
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
  ProgressRing,
  Skeleton,
} from "@/components/ui";
import {
  AnimatedNumber,
  PageContent,
  ContentGrid,
  ContentGridItem,
} from "@/components/shared/page-transition";
import type {
  MasteryStatus,
  RecommendationResponse,
} from "@/components/knowledge-graph/types";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/utils";

interface AnalyticsSummary {
  overall_mastery: number;
  average_score: number;
  total_attempts: number;
  pass_rate: number;
  improvement_delta: number;
  mastered_count: number;
  improving_count: number;
  weak_count: number;
  total_concepts: number;
}

interface LearningTrendPoint {
  result_id: string;
  assessment_id: string;
  assessment_title: string;
  concept_id: string | null;
  concept_title: string | null;
  course_title: string | null;
  score: number;
  passed: boolean;
  completed_at: string;
}

interface TopicScoreItem {
  concept_id: string;
  concept_title: string;
  course_id: string;
  course_title: string;
  mastery_score: number | null;
  first_score: number | null;
  latest_score: number | null;
  delta: number | null;
  attempt_count: number;
  status: MasteryStatus;
}

interface AnalyticsResponse {
  summary: AnalyticsSummary;
  learning_trends: LearningTrendPoint[];
  topic_scores: TopicScoreItem[];
}

const STATUS_BADGE_VARIANT: Record<
  MasteryStatus,
  "success" | "accent" | "warning" | "outline"
> = {
  mastered: "success",
  improving: "accent",
  weak: "warning",
  not_assessed: "outline",
};

const STATUS_BAR_COLOR: Record<MasteryStatus, string> = {
  mastered: "#10B981",
  improving: "var(--accent-blue)",
  weak: "#EF4444",
  not_assessed: "#475569",
};

const TOOLTIP_STYLE = {
  backgroundColor: "#17243A",
  border: "1px solid rgba(185,202,230,0.12)",
  borderRadius: "0.75rem",
  color: "#EDF2FA",
  fontSize: "0.75rem",
};

function AnalyticsSkeleton() {
  return (
    <div className="space-y-6 mt-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((idx) => (
          <Card key={idx} variant="glass">
            <CardContent className="p-6 space-y-3">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-8 w-20" />
              <Skeleton className="h-3 w-32" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {[0, 1].map((idx) => (
          <Card key={idx} variant="glass">
            <CardHeader>
              <Skeleton className="h-5 w-44" />
              <Skeleton className="h-3.5 w-64" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-64 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card variant="glass">
        <CardHeader>
          <Skeleton className="h-5 w-52" />
          <Skeleton className="h-3.5 w-72" />
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </CardContent>
      </Card>
    </div>
  );
}

export function AnalyticsClient() {
  const prefersReducedMotion = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const [animateLine, setAnimateLine] = useState(true);
  const [animateBar, setAnimateBar] = useState(true);
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [courses, setCourses] = useState<{ id: string; title: string }[]>([]);
  const [recommendation, setRecommendation] =
    useState<RecommendationResponse | null>(null);
  const [selectedCourseId, setSelectedCourseId] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [recLoading, setRecLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [recError, setRecError] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
    apiFetch<Array<{ id: string; title: string; slug: string }>>("/api/courses")
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) {
          setCourses((prev) => {
            const seen = new Map(prev.map((c) => [c.id, c.title]));
            for (const item of res) {
              if (!seen.has(item.id)) {
                seen.set(item.id, item.title);
              }
            }
            return Array.from(seen.entries()).map(([id, title]) => ({ id, title }));
          });
        }
      })
      .catch(() => {});
  }, []);

  const loadAnalytics = useCallback(
    async (courseId: string, showSkeleton = true) => {
      if (showSkeleton) setLoading(true);
      setError(null);
      try {
        const qs =
          courseId !== "all" ? `?course_id=${encodeURIComponent(courseId)}` : "";
        const res = await apiFetch<AnalyticsResponse>(`/api/analytics${qs}`);
        setData(res);
        setCourses((prev) => {
          const seen = new Map<string, string>(prev.map((c) => [c.id, c.title]));
          for (const item of res.topic_scores) {
            if (!seen.has(item.course_id)) {
              seen.set(item.course_id, item.course_title);
            }
          }
          return Array.from(seen.entries()).map(([id, title]) => ({ id, title }));
        });
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load performance analytics"
        );
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const loadRecommendation = useCallback(async (courseId: string) => {
    setRecLoading(true);
    setRecError(null);
    try {
      const qs =
        courseId !== "all" ? `?course_id=${encodeURIComponent(courseId)}` : "";
      const res = await apiFetch<RecommendationResponse>(
        `/api/recommendation${qs}`
      );
      setRecommendation(res);
    } catch (err) {
      setRecError(
        err instanceof Error
          ? err.message
          : "Failed to load revision recommendation"
      );
    } finally {
      setRecLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics(selectedCourseId, true);
    loadRecommendation(selectedCourseId);
  }, [loadAnalytics, loadRecommendation, selectedCourseId]);

  useEffect(() => {
    const onFocus = () => {
      loadAnalytics(selectedCourseId, false);
      loadRecommendation(selectedCourseId);
    };
    window.addEventListener("focus", onFocus);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel("learnova-mastery");
      channel.onmessage = () => {
        loadAnalytics(selectedCourseId, false);
        loadRecommendation(selectedCourseId);
      };
    }

    return () => {
      window.removeEventListener("focus", onFocus);
      channel?.close();
    };
  }, [loadAnalytics, loadRecommendation, selectedCourseId]);

  const trendChartData = useMemo(() => {
    if (!data) return [];
    return data.learning_trends.map((pt, idx) => ({
      index: idx + 1,
      label: new Date(pt.completed_at).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
      score: pt.score,
      assessment: pt.assessment_title,
      concept: pt.concept_title || "General",
    }));
  }, [data]);

  const topicChartData = useMemo(() => {
    if (!data) return [];
    return data.topic_scores.map((t) => ({
      name:
        t.concept_title.length > 16
          ? `${t.concept_title.slice(0, 15)}…`
          : t.concept_title,
      fullTitle: t.concept_title,
      score: t.mastery_score ?? t.latest_score ?? 0,
      firstScore: t.first_score ?? 0,
      latestScore: t.latest_score ?? 0,
      status: t.status,
    }));
  }, [data]);

  const improvementTopics = useMemo(() => {
    if (!data) return [];
    return data.topic_scores.filter((t) => t.attempt_count > 0);
  }, [data]);

  const hasAttempts = Boolean(data && data.summary.total_attempts > 0);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <PageContent>
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Badge variant="accent">Performance Analytics</Badge>
            <h1 className="mt-2 text-h1 text-foreground">
              Mastery &amp; Progress Insights
            </h1>
            <p className="text-body text-muted-foreground">
              Real-time trends from your assessment submissions and concept
              mastery scores.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                loadAnalytics(selectedCourseId, false);
                loadRecommendation(selectedCourseId);
              }}
              disabled={loading}
            >
              <RefreshCw
                className={cn("h-4 w-4", loading && "animate-spin")}
              />
              Refresh
            </Button>
            <Button variant="primary" size="sm" asChild>
              <Link href="/assessments">
                <ClipboardCheck className="h-4 w-4" />
                Take Assessment
              </Link>
            </Button>
          </div>
        </div>

        {/* Course Filter Pills */}
        {courses.length > 1 ? (
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="text-caption text-muted-foreground mr-1">
              Course:
            </span>
            <button
              type="button"
              onClick={() => setSelectedCourseId("all")}
              className={cn(
                "relative isolate rounded-full px-3.5 py-1.5 text-caption transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-violet/60",
                selectedCourseId === "all"
                  ? "text-white"
                  : "bg-surface-elevated text-muted-foreground hover:text-foreground"
              )}
            >
              {selectedCourseId === "all" ? (
                <motion.span
                  layoutId="analytics-course-tab"
                  transition={prefersReducedMotion ? { duration: 0 } : SNAPPY_SPRING}
                  className="absolute inset-0 -z-10 rounded-full bg-brand-gradient shadow-glow"
                />
              ) : null}
              All Courses
            </button>
            {courses.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCourseId(c.id)}
                className={cn(
                  "relative isolate rounded-full px-3.5 py-1.5 text-caption transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-violet/60",
                  selectedCourseId === c.id
                    ? "text-white"
                    : "bg-surface-elevated text-muted-foreground hover:text-foreground"
                )}
              >
                {selectedCourseId === c.id ? (
                  <motion.span
                    layoutId="analytics-course-tab"
                    transition={prefersReducedMotion ? { duration: 0 } : SNAPPY_SPRING}
                    className="absolute inset-0 -z-10 rounded-full bg-brand-gradient shadow-glow"
                  />
                ) : null}
                {c.title}
              </button>
            ))}
          </div>
        ) : null}

        {loading ? (
          <AnalyticsSkeleton />
        ) : error ? (
          <Card variant="glass" className="mt-8">
            <CardContent className="flex flex-col items-center justify-center gap-3 p-8 text-center">
              <AlertTriangle className="h-8 w-8 text-status-danger" />
              <p className="text-body text-foreground">{error}</p>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => loadAnalytics(selectedCourseId, true)}
              >
                Try again
              </Button>
            </CardContent>
          </Card>
        ) : !hasAttempts ? (
          /* Designed Empty State for New Users */
          <Card variant="glass" className="mt-8">
            <CardContent className="flex flex-col items-center justify-center gap-4 p-10 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-border-strong bg-surface-elevated">
                <BarChart3 className="h-7 w-7 text-purple-400" />
              </div>
              <div className="max-w-md space-y-1.5">
                <h2 className="text-h2 text-foreground">
                  No assessment analytics yet
                </h2>
                <p className="text-body text-muted-foreground">
                  Complete your first diagnostic assessment to unlock learning
                  trends, topic-wise mastery charts, and personalized Gemini
                  revision plans.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Button variant="primary" asChild>
                  <Link href="/assessments">Start First Assessment</Link>
                </Button>
                <Button variant="secondary" asChild>
                  <Link href="/tutor">
                    <Bot className="h-4 w-4" />
                    Warm up with AI Tutor
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Summary KPI Cards */}
            <ContentGrid className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <ContentGridItem>
                <Card variant="glass" interactive className="h-full">
                  <CardContent className="flex items-center gap-4 p-6">
                    <ProgressRing
                      value={data?.summary.overall_mastery ?? 0}
                      size={64}
                      strokeWidth={6}
                    />
                    <div>
                      <p className="text-caption text-muted-foreground">
                        Overall Mastery
                      </p>
                      <p className="font-mono text-h2 text-foreground tabular-nums">
                        <AnimatedNumber
                          value={data?.summary.overall_mastery ?? 0}
                          suffix="%"
                        />
                      </p>
                      <p className="text-caption text-muted-foreground">
                        <span className="font-mono text-foreground/80">
                          {data?.summary.mastered_count}/
                          {data?.summary.total_concepts}
                        </span>{" "}
                        mastered
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </ContentGridItem>

              <ContentGridItem>
                <Card variant="glass" interactive className="h-full">
                  <CardContent className="flex items-center justify-between p-6">
                    <div>
                      <p className="text-caption text-muted-foreground">
                        Average Score
                      </p>
                      <p className="mt-1 font-mono text-h1 text-foreground tabular-nums">
                        <AnimatedNumber
                          value={data?.summary.average_score ?? 0}
                          suffix="%"
                        />
                      </p>
                      <p className="text-caption text-muted-foreground">
                        Across{" "}
                        <span className="font-mono text-foreground/80">
                          {data?.summary.total_attempts}
                        </span>{" "}
                        {data?.summary.total_attempts === 1
                          ? "attempt"
                          : "attempts"}
                      </p>
                    </div>
                    <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-border-strong bg-surface-elevated">
                      <BarChart3 className="h-5 w-5 text-blue-400" />
                    </div>
                  </CardContent>
                </Card>
              </ContentGridItem>

              <ContentGridItem>
                <Card interactive className="h-full">
                  <CardContent className="flex items-center justify-between p-6">
                    <div>
                      <p className="text-caption text-muted-foreground">
                        Improvement Delta
                      </p>
                      <p
                        className={cn(
                          "mt-1 font-mono text-h1 tabular-nums",
                          (data?.summary.improvement_delta ?? 0) >= 0
                            ? "text-emerald-400"
                            : "text-amber-400"
                        )}
                      >
                        <AnimatedNumber
                          value={data?.summary.improvement_delta ?? 0}
                          prefix={(data?.summary.improvement_delta ?? 0) >= 0 ? "+" : ""}
                          suffix="%"
                        />
                      </p>
                      <p className="text-caption text-muted-foreground">
                        First vs. latest attempt
                      </p>
                    </div>
                    <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-border-strong bg-surface-elevated">
                      <TrendingUp className="h-5 w-5 text-purple-400" />
                    </div>
                  </CardContent>
                </Card>
              </ContentGridItem>

              <ContentGridItem>
                <Card interactive className="h-full">
                  <CardContent className="flex items-center justify-between p-6">
                    <div>
                      <p className="text-caption text-muted-foreground">
                        Pass Rate
                      </p>
                      <p className="mt-1 font-mono text-h1 text-foreground tabular-nums">
                        <AnimatedNumber
                          value={data?.summary.pass_rate ?? 0}
                          suffix="%"
                        />
                      </p>
                      <p className="text-caption text-muted-foreground">
                        <span className="font-mono text-foreground/80">
                          {data?.summary.weak_count ?? 0}
                        </span>{" "}
                        weak{" "}
                        {data?.summary.weak_count === 1 ? "concept" : "concepts"}
                      </p>
                    </div>
                    <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-border-strong bg-surface-elevated">
                      <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    </div>
                  </CardContent>
                </Card>
              </ContentGridItem>
            </ContentGrid>

            {/* Charts Grid: Learning Trends (Line) + Topic-Wise Scores (Bar) */}
            <section className="mt-8 grid gap-6 lg:grid-cols-2">
              <Card variant="glass" className="min-w-0">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <CardTitle>Learning Trends Over Time</CardTitle>
                      <CardDescription>
                        Chronological assessment scores with 70% mastery target
                      </CardDescription>
                    </div>
                    <Badge variant="outline">
                      {trendChartData.length} submissions
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="h-64 w-full">
                    {mounted ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart
                          data={trendChartData}
                          margin={{ top: 10, right: 16, left: -16, bottom: 0 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="rgba(255,255,255,0.06)"
                          />
                          <XAxis
                            dataKey="label"
                            stroke="#94A3B8"
                            fontSize={12}
                            tickLine={false}
                            axisLine={false}
                          />
                          <YAxis
                            domain={[0, 100]}
                            stroke="#94A3B8"
                            fontSize={12}
                            tickLine={false}
                            axisLine={false}
                          />
                          <Tooltip
                            contentStyle={TOOLTIP_STYLE}
                            formatter={(value) => [`${value}%`, "Score"]}
                            labelFormatter={(_, payload) => {
                              const item = payload?.[0]?.payload as
                                | { assessment?: string; concept?: string }
                                | undefined;
                              return item
                                ? `${item.assessment} (${item.concept})`
                                : "";
                            }}
                          />
                          <ReferenceLine
                            y={70}
                            stroke="#10B981"
                            strokeDasharray="4 4"
                            strokeOpacity={0.65}
                          />
                          <Line
                            type="monotone"
                            dataKey="score"
                            stroke="var(--accent-violet)"
                            strokeWidth={2.5}
                            dot={{ r: 4, fill: "var(--accent-blue)", strokeWidth: 0 }}
                            activeDot={{ r: 6, fill: "var(--accent-violet)" }}
                            isAnimationActive={animateLine && !prefersReducedMotion}
                            animationDuration={850}
                            animationEasing="ease-out"
                            onAnimationEnd={() => setAnimateLine(false)}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full w-full rounded-md bg-surface-elevated/40 animate-pulse flex items-center justify-center text-caption text-muted-foreground">
                        Initializing trend chart...
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card variant="glass" className="min-w-0">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <CardTitle>Topic-Wise Mastery Scores</CardTitle>
                      <CardDescription>
                        Current recency-weighted mastery across concepts
                      </CardDescription>
                    </div>
                    <Badge variant="outline">
                      {topicChartData.length} topics
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="h-64 w-full">
                    {mounted ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={topicChartData}
                          margin={{ top: 10, right: 16, left: -16, bottom: 0 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="rgba(255,255,255,0.06)"
                          />
                          <XAxis
                            dataKey="name"
                            stroke="#94A3B8"
                            fontSize={11}
                            tickLine={false}
                            axisLine={false}
                          />
                          <YAxis
                            domain={[0, 100]}
                            stroke="#94A3B8"
                            fontSize={12}
                            tickLine={false}
                            axisLine={false}
                          />
                          <Tooltip
                            contentStyle={TOOLTIP_STYLE}
                            formatter={(value) => [`${value}%`, "Mastery"]}
                            labelFormatter={(_, payload) => {
                              const item = payload?.[0]?.payload as
                                | { fullTitle?: string }
                                | undefined;
                              return item?.fullTitle || "";
                            }}
                          />
                          <Bar
                            dataKey="score"
                            radius={[6, 6, 0, 0]}
                            isAnimationActive={animateBar && !prefersReducedMotion}
                            animationDuration={850}
                            animationEasing="ease-out"
                            onAnimationEnd={() => setAnimateBar(false)}
                          >
                            {topicChartData.map((entry, idx) => (
                              <Cell
                                key={`cell-${idx}`}
                                fill={STATUS_BAR_COLOR[entry.status]}
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full w-full rounded-md bg-surface-elevated/40 animate-pulse flex items-center justify-center text-caption text-muted-foreground">
                        Initializing topic mastery chart...
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </section>

            {/* Improvement Tracking (Before vs After) */}
            <section className="mt-8">
              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <CardTitle>Improvement Tracking</CardTitle>
                      <CardDescription>
                        Before vs. after score progression per assessed topic
                      </CardDescription>
                    </div>
                    <Link
                      href="/knowledge-graph"
                      className="inline-flex items-center gap-1 text-caption text-purple-300 hover:text-purple-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-violet/60 rounded"
                    >
                      Inspect in Learning Twin
                    </Link>
                  </div>
                </CardHeader>
                <CardContent className="grid gap-3 sm:grid-cols-2">
                  {improvementTopics.map((topic) => (
                    <div
                      key={topic.concept_id}
                      className="min-w-0 flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-elevated p-4"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="min-w-0 flex items-center gap-2">
                          <p className="truncate text-body font-medium text-foreground">
                            {topic.concept_title}
                          </p>
                          <Badge
                            variant={STATUS_BADGE_VARIANT[topic.status]}
                            className="shrink-0"
                          >
                            {topic.status.replace("_", " ")}
                          </Badge>
                        </div>
                        <p className="text-caption text-muted-foreground">
                          {topic.course_title} · {topic.attempt_count}{" "}
                          {topic.attempt_count === 1 ? "attempt" : "attempts"}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        {topic.delta !== null ? (
                          <div className="space-y-0.5">
                            <span
                              className={cn(
                                "inline-flex items-center gap-0.5 text-body font-semibold tabular-nums",
                                topic.delta >= 0
                                  ? "text-emerald-400"
                                  : "text-amber-400"
                              )}
                            >
                              {topic.delta >= 0 ? (
                                <ArrowUpRight className="h-4 w-4" />
                              ) : (
                                <ArrowDownRight className="h-4 w-4" />
                              )}
                              {topic.delta >= 0 ? "+" : ""}
                              {Math.round(topic.delta)}%
                            </span>
                            <p className="text-caption text-muted-foreground tabular-nums">
                              {Math.round(topic.first_score ?? 0)}% →{" "}
                              {Math.round(topic.latest_score ?? 0)}%
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-0.5">
                            <span className="text-body font-semibold text-foreground tabular-nums">
                              {Math.round(topic.latest_score ?? 0)}%
                            </span>
                            <p className="text-caption text-muted-foreground">
                              Baseline
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </section>
          </>
        )}

        {/* AI Revision Recommendations (reuses Phase 3 Gemini pattern) */}
        <section className="mt-8">
          <Card variant="glass" className="p-5 sm:p-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="space-y-2 max-w-3xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-gradient px-2.5 py-0.5 text-caption font-semibold text-white">
                    <Sparkles className="h-3.5 w-3.5" />
                    AI Revision Recommendation
                  </span>
                  {recommendation?.concept_title ? (
                    <Badge
                      variant={
                        recommendation.status
                          ? STATUS_BADGE_VARIANT[recommendation.status]
                          : "outline"
                      }
                    >
                      Focus: {recommendation.concept_title}
                      {recommendation.mastery_score !== null &&
                      recommendation.mastery_score !== undefined
                        ? ` (${Math.round(recommendation.mastery_score)}%)`
                        : ""}
                    </Badge>
                  ) : null}
                </div>

                {recLoading ? (
                  <div className="space-y-2 pt-1">
                    <Skeleton className="h-4 w-full max-w-xl" />
                    <Skeleton className="h-4 w-3/4 max-w-md" />
                  </div>
                ) : recError ? (
                  <p className="text-body text-status-danger" role="alert">
                    {recError}
                  </p>
                ) : (
                  <p className="text-body text-foreground leading-relaxed">
                    {recommendation?.recommendation}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => loadRecommendation(selectedCourseId)}
                  disabled={recLoading}
                >
                  <RefreshCw
                    className={cn("h-4 w-4", recLoading && "animate-spin")}
                  />
                  Refresh AI
                </Button>
                {recommendation?.concept_title ? (
                  <Button variant="primary" size="sm" asChild>
                    <Link
                      href={`/tutor?topic=${encodeURIComponent(
                        recommendation.concept_title
                      )}`}
                    >
                      <Bot className="h-4 w-4" />
                      Revise with Tutor
                    </Link>
                  </Button>
                ) : null}
              </div>
            </div>
          </Card>
        </section>
      </PageContent>
    </main>
  );
}
