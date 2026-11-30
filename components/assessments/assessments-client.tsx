"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  animate,
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
} from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Flame,
  Lightbulb,
  Loader2,
  Play,
  Sparkles,
  TrendingUp,
  Zap,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  ProgressBar,
  ProgressRing,
  Skeleton,
} from "@/components/ui";
import {
  PageContent,
  ContentGrid,
  ContentGridItem,
} from "@/components/shared/page-transition";
import { SNAPPY_SPRING } from "@/lib/motion";
import {
  MasteryTransitionCard,
  STATUS_STYLE,
  StatusIcon,
} from "@/components/knowledge-graph/mastery-transition";
import { ConceptResources } from "@/components/resources/concept-resources";
import type { MasteryStatus } from "@/components/knowledge-graph/types";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/utils";

interface CatalogConcept {
  id: string;
  title: string;
  summary: string | null;
  order_index: number;
  question_count: number;
  mastery_score: number | null;
  status: MasteryStatus;
}

interface CatalogCourse {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  difficulty: string;
  concepts: CatalogConcept[];
}

interface AdaptiveQuestion {
  id: string;
  concept_id: string;
  concept_title: string;
  difficulty: number;
  question_type: string;
  question_text: string;
  options: string[];
  question_number: number;
  max_questions: number;
}

interface AdaptiveSessionState {
  session_id: string;
  course_id: string | null;
  course_title: string | null;
  status: "in_progress" | "completed";
  xp_earned: number;
  streak: number;
  best_streak: number;
  total_answered: number;
  total_correct: number;
  current_concept_index: number;
  total_concepts: number;
  current_difficulty: number;
}

interface AdaptiveStartResponse {
  session: AdaptiveSessionState;
  question: AdaptiveQuestion;
}

interface AdaptiveFeedback {
  question_id: string;
  correct: boolean;
  correct_answer: string;
  explanation: string;
  xp_awarded: number;
  previous_difficulty: number;
  next_difficulty: number;
}

interface AdaptiveLevelUp {
  concept_id: string;
  concept_title: string;
  from_status: MasteryStatus;
  to_status: MasteryStatus;
  previous_score: number | null;
  new_score: number;
  mastery_level: number;
}

interface AdaptiveConceptSummary {
  concept_id: string;
  concept_title: string;
  mastery_level: number;
  previous_score: number | null;
  new_score: number;
  score_delta: number;
  previous_status: MasteryStatus;
  new_status: MasteryStatus;
  leveled_up: boolean;
  confidence: number;
  questions_answered: number;
  correct_count: number;
  xp_earned: number;
  stop_reason: string;
}

interface AdaptiveSessionSummary {
  session_id: string;
  total_xp: number;
  total_answered: number;
  total_correct: number;
  accuracy: number;
  best_streak: number;
  concepts_assessed: AdaptiveConceptSummary[];
  concepts_leveled_up: AdaptiveConceptSummary[];
  most_improved_concept: AdaptiveConceptSummary | null;
}

interface AdaptiveAnswerResponse {
  session: AdaptiveSessionState;
  feedback: AdaptiveFeedback;
  concept_completed: boolean;
  concept_result: AdaptiveConceptSummary | null;
  level_up: AdaptiveLevelUp | null;
  next_question: AdaptiveQuestion | null;
  session_summary: AdaptiveSessionSummary | null;
}

function XpTweenCounter({
  value,
  fromZero = false,
  className,
}: {
  value: number;
  fromZero?: boolean;
  className?: string;
}) {
  const prefersReducedMotion = useReducedMotion();
  const motionVal = useMotionValue(fromZero ? 0 : value);
  const [display, setDisplay] = useState(fromZero ? 0 : value);

  useEffect(() => {
    if (prefersReducedMotion) {
      setDisplay(Math.round(value));
      return;
    }
    const controls = animate(motionVal, value, {
      duration: 0.55,
      ease: "easeOut",
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    return () => controls.stop();
  }, [value, motionVal, prefersReducedMotion]);

  return <span className={cn("tabular-nums", className)}>{display}</span>;
}

function DifficultyMeter({ level }: { level: number }) {
  const prefersReducedMotion = useReducedMotion();
  const labels = ["Intro", "Foundations", "Core", "Applied", "Mastery"];
  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-1" aria-label={`Difficulty ${level} of 5`}>
        {[1, 2, 3, 4, 5].map((step) => (
          <motion.span
            key={step}
            layout={!prefersReducedMotion}
            animate={{
              scale: !prefersReducedMotion && step === level ? 1.15 : 1,
              opacity: step <= level ? 1 : 0.25,
            }}
            transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.2 }}
            className={cn(
              "h-2 w-4 rounded-full transition-colors",
              step <= level
                ? "bg-gradient-to-r from-accent-violet to-accent-blue"
                : "bg-border-strong"
            )}
          />
        ))}
      </div>
      <span className="text-caption font-medium text-purple-200">
        L{level} · {labels[level - 1] || "Core"}
      </span>
    </div>
  );
}

export function AssessmentsClient({
  initialCourse,
}: {
  initialCourse?: string;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [catalog, setCatalog] = useState<CatalogCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [startingId, setStartingId] = useState<string | null>(null);

  const [session, setSession] = useState<AdaptiveSessionState | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<AdaptiveQuestion | null>(null);
  const [selectedOption, setSelectedOption] = useState<string>("");
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const [answerError, setAnswerError] = useState<string | null>(null);

  const [lastFeedback, setLastFeedback] = useState<AdaptiveFeedback | null>(null);
  const [pendingNextQuestion, setPendingNextQuestion] = useState<AdaptiveQuestion | null>(null);
  const [pendingSummary, setPendingSummary] = useState<AdaptiveSessionSummary | null>(null);
  const [levelUpModal, setLevelUpModal] = useState<AdaptiveLevelUp | null>(null);
  const [sessionSummary, setSessionSummary] = useState<AdaptiveSessionSummary | null>(null);
  const levelUpTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoStartedCourseRef = useRef<string | null>(null);

  function clearLevelUpTimer() {
    if (levelUpTimerRef.current !== null) {
      clearTimeout(levelUpTimerRef.current);
      levelUpTimerRef.current = null;
    }
  }

  useEffect(() => {
    return () => clearLevelUpTimer();
  }, []);

  async function loadCatalog() {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await apiFetch<CatalogCourse[]>("/api/assessments/adaptive/catalog");
      setCatalog(data);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to load diagnostic catalog");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCatalog();
  }, []);

  useEffect(() => {
    if (!initialCourse || loading || session || catalog.length === 0) return;
    if (autoStartedCourseRef.current === initialCourse) return;

    const needle = initialCourse.trim().toLowerCase();
    const matched = catalog.find(
      (c) =>
        c.id === initialCourse ||
        c.slug.toLowerCase() === needle ||
        c.title.toLowerCase() === needle
    );
    if (matched) {
      autoStartedCourseRef.current = initialCourse;
      void startDiagnostic({ key: `course:${matched.id}`, courseId: matched.id });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCourse, loading, catalog, session]);

  function broadcastMasteryUpdate() {
    if (typeof BroadcastChannel !== "undefined") {
      const channel = new BroadcastChannel("learnova-mastery");
      channel.postMessage({ type: "assessment_submitted" });
      channel.close();
    }
  }

  async function startDiagnostic(params: {
    key: string;
    courseId?: string;
    conceptIds?: string[];
  }) {
    clearLevelUpTimer();
    setStartingId(params.key);
    setAnswerError(null);
    setLastFeedback(null);
    setPendingNextQuestion(null);
    setPendingSummary(null);
    setLevelUpModal(null);
    setSessionSummary(null);
    setSelectedOption("");

    try {
      const resp = await apiFetch<AdaptiveStartResponse>("/api/assessments/adaptive/start", {
        method: "POST",
        body: JSON.stringify({
          course_id: params.courseId ?? null,
          concept_ids: params.conceptIds ?? null,
          max_concepts: 3,
        }),
      });
      setSession(resp.session);
      setCurrentQuestion(resp.question);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Unable to start adaptive diagnostic");
    } finally {
      setStartingId(null);
    }
  }

  async function handleSubmitAnswer() {
    if (!session || !currentQuestion || !selectedOption || submittingAnswer || lastFeedback) {
      return;
    }
    setSubmittingAnswer(true);
    setAnswerError(null);

    try {
      const resp = await apiFetch<AdaptiveAnswerResponse>("/api/assessments/adaptive/answer", {
        method: "POST",
        body: JSON.stringify({
          session_id: session.session_id,
          question_id: currentQuestion.id,
          answer: selectedOption,
        }),
      });

      setSession(resp.session);
      setLastFeedback(resp.feedback);
      setPendingNextQuestion(resp.next_question);
      setPendingSummary(resp.session_summary);

      if (resp.concept_completed) {
        broadcastMasteryUpdate();
      }

      if (resp.level_up) {
        clearLevelUpTimer();
        levelUpTimerRef.current = setTimeout(() => {
          levelUpTimerRef.current = null;
          setLevelUpModal(resp.level_up);
        }, 520);
      }
    } catch (err) {
      setAnswerError(err instanceof Error ? err.message : "Failed to submit answer");
    } finally {
      setSubmittingAnswer(false);
    }
  }

  function advanceAfterFeedback() {
    clearLevelUpTimer();
    setLevelUpModal(null);
    setLastFeedback(null);
    setSelectedOption("");

    if (pendingSummary) {
      setSessionSummary(pendingSummary);
      setCurrentQuestion(null);
      setPendingNextQuestion(null);
      setPendingSummary(null);
      loadCatalog();
      return;
    }

    if (pendingNextQuestion) {
      setCurrentQuestion(pendingNextQuestion);
      setPendingNextQuestion(null);
    }
  }

  function resetToCatalog() {
    clearLevelUpTimer();
    setSession(null);
    setCurrentQuestion(null);
    setLastFeedback(null);
    setPendingNextQuestion(null);
    setPendingSummary(null);
    setLevelUpModal(null);
    setSessionSummary(null);
    setSelectedOption("");
    setAnswerError(null);
    loadCatalog();
  }

  // 1. End-of-Session Summary Screen
  if (sessionSummary) {
    const highlight = sessionSummary.most_improved_concept;
    return (
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <PageContent>
          <Card variant="glass" className="overflow-hidden">
            <CardHeader className="border-b border-border">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <Badge variant="accent" className="gap-1.5">
                    <Award className="h-3.5 w-3.5" />
                    Diagnostic Complete
                  </Badge>
                  <CardTitle className="mt-2 text-h1">
                    Session Mastery Summary
                  </CardTitle>
                  <CardDescription>
                    Adaptive results synced with your Learning Twin and Analytics
                  </CardDescription>
                </div>
                <ProgressRing
                  value={sessionSummary.accuracy}
                  size={88}
                  strokeWidth={7}
                  label="Accuracy"
                />
              </div>
            </CardHeader>

            <CardContent className="space-y-6 pt-6">
              {/* Key Metrics Row */}
              <div className="grid gap-4 sm:grid-cols-3">
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  className="rounded-lg border border-accent-violet/40 bg-accent-violet/10 p-4"
                >
                  <div className="flex items-center gap-2 text-caption text-purple-200">
                    <Zap className="h-4 w-4 text-accent-violet" />
                    Total XP Earned
                  </div>
                  <p className="mt-1 text-h1 font-bold text-foreground">
                    +<XpTweenCounter value={sessionSummary.total_xp} fromZero /> XP
                  </p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.08 }}
                  className="rounded-lg border border-border bg-surface-elevated p-4"
                >
                  <div className="flex items-center gap-2 text-caption text-muted-foreground">
                    <Flame className="h-4 w-4 text-accent-blue" />
                    Best Streak
                  </div>
                  <p className="mt-1 text-h1 font-bold text-foreground tabular-nums">
                    {sessionSummary.best_streak}
                  </p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.16 }}
                  className="rounded-lg border border-border bg-surface-elevated p-4"
                >
                  <div className="flex items-center gap-2 text-caption text-muted-foreground">
                    <TrendingUp className="h-4 w-4 text-emerald-400" />
                    Concepts Leveled
                  </div>
                  <p className="mt-1 text-h1 font-bold text-foreground tabular-nums">
                    {sessionSummary.concepts_leveled_up.length} / {sessionSummary.concepts_assessed.length}
                  </p>
                </motion.div>
              </div>

              {/* Animated Highlight Reveal */}
              {highlight ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.22, ease: "easeOut" }}
                  className="space-y-2"
                >
                  <div className="flex items-center gap-2 text-caption font-semibold text-purple-200">
                    <Sparkles className="h-4 w-4 text-accent-violet" />
                    Session Highlight — Top Growth Concept
                  </div>
                  {highlight.leveled_up ? (
                    <MasteryTransitionCard
                      title={highlight.concept_title}
                      subtitle={`${highlight.correct_count}/${highlight.questions_answered} correct · +${highlight.xp_earned} XP`}
                      fromStatus={highlight.previous_status}
                      toStatus={highlight.new_status}
                      newScore={highlight.new_score}
                    />
                  ) : (
                    <div className="rounded-lg border border-accent-blue/40 bg-accent-blue/10 p-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-h3 font-semibold text-foreground">
                          {highlight.concept_title}
                        </p>
                        <p className="text-caption text-muted-foreground">
                          {highlight.correct_count}/{highlight.questions_answered} correct · Level {highlight.mastery_level}/5 · +{highlight.xp_earned} XP
                        </p>
                      </div>
                      <Badge variant="accent">
                        Mastery: {Math.round(highlight.new_score)}%
                      </Badge>
                    </div>
                  )}
                </motion.div>
              ) : null}

              {/* Concepts Breakdown */}
              <div className="space-y-3">
                <h3 className="text-h3 text-foreground">Concepts Assessed</h3>
                <div className="grid gap-3">
                  {sessionSummary.concepts_assessed.map((c, idx) => {
                    const style = STATUS_STYLE[c.new_status];
                    const fromLabel = STATUS_STYLE[c.previous_status].label;
                    return (
                      <motion.div
                        key={c.concept_id}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.1 + idx * 0.06 }}
                        className={cn(
                          "rounded-md border p-4 flex flex-wrap items-center justify-between gap-3",
                          c.leveled_up
                            ? "border-accent-violet/50 bg-accent-violet/10"
                            : "border-border bg-surface-elevated"
                        )}
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-body font-semibold text-foreground">
                              {c.concept_title}
                            </span>
                            {c.leveled_up ? (
                              <Badge variant="accent" className="text-[11px]">
                                Leveled Up: {fromLabel} → {style.label}
                              </Badge>
                            ) : null}
                          </div>
                          <p className="text-caption text-muted-foreground">
                            {c.correct_count}/{c.questions_answered} correct · +{c.xp_earned} XP · Mastery {Math.round(c.new_score)}%
                          </p>
                        </div>

                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
                            style.pill
                          )}
                        >
                          <StatusIcon status={c.new_status} className={cn("h-3.5 w-3.5", style.iconColor)} />
                          {style.label}
                        </span>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            </CardContent>

            <CardFooter className="flex flex-wrap justify-between gap-3 border-t border-border pt-6">
              <Button variant="secondary" onClick={resetToCatalog}>
                <ArrowLeft className="h-4 w-4" />
                Back to Diagnostic Hub
              </Button>
              <div className="flex flex-wrap items-center gap-2.5">
                <Button variant="secondary" asChild>
                  <Link href="/knowledge-graph">Inspect Learning Twin</Link>
                </Button>
                <Button variant="primary" asChild>
                  <Link href="/analytics">View Analytics</Link>
                </Button>
              </div>
            </CardFooter>
          </Card>
        </PageContent>
      </main>
    );
  }

  // 2. Active Adaptive Diagnostic Session
  if (session && currentQuestion) {
    const streakTier =
      session.streak >= 3
        ? "border-accent-violet bg-gradient-to-r from-accent-violet/25 to-accent-blue/20 shadow-[0_0_26px_-2px_rgba(124,58,237,0.65)] text-purple-100"
        : session.streak === 2
        ? "border-accent-violet/70 bg-accent-violet/15 shadow-[0_0_18px_-4px_rgba(124,58,237,0.45)] text-purple-200"
        : session.streak === 1
        ? "border-accent-blue/55 bg-accent-blue/10 text-blue-200"
        : "border-border bg-surface-elevated text-muted-foreground";

    const conceptProgressPct =
      (currentQuestion.question_number / currentQuestion.max_questions) * 100;

    return (
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <PageContent>
          {/* Top HUD Bar */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <Button variant="ghost" size="sm" onClick={resetToCatalog}>
              <ArrowLeft className="h-4 w-4" />
              Exit Diagnostic
            </Button>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Live XP Counter */}
              <div className="relative inline-flex items-center gap-2 rounded-full border border-accent-violet/45 bg-accent-violet/15 px-3.5 py-1.5 font-mono text-caption font-semibold text-purple-100">
                <Zap className="h-3.5 w-3.5 text-accent-violet" />
                <span>
                  <XpTweenCounter value={session.xp_earned} /> XP
                </span>
                <AnimatePresence>
                  {lastFeedback?.correct && lastFeedback.xp_awarded > 0 ? (
                    <motion.span
                      key={lastFeedback.question_id}
                      initial={{ opacity: 0, y: 6, scale: 0.8 }}
                      animate={{ opacity: 1, y: -18, scale: 1 }}
                      exit={{ opacity: 0, y: -28 }}
                      transition={{ duration: 0.65, ease: "easeOut" }}
                      className="pointer-events-none absolute -top-1 right-2 rounded-full bg-brand-gradient px-2 py-0.5 text-[10px] font-bold text-white shadow-glow"
                    >
                      +{lastFeedback.xp_awarded} XP
                    </motion.span>
                  ) : null}
                </AnimatePresence>
              </div>

              {/* Escalating Streak Counter */}
              <motion.div
                animate={
                  prefersReducedMotion
                    ? undefined
                    : { scale: session.streak >= 2 ? [1, 1.06, 1] : 1 }
                }
                transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.3 }}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-caption font-semibold transition-all duration-300",
                  streakTier
                )}
              >
                <Flame
                  className={cn(
                    "h-3.5 w-3.5 transition-transform",
                    session.streak >= 3 && !prefersReducedMotion && "animate-pulse text-accent-violet",
                    session.streak >= 3 && prefersReducedMotion && "text-accent-violet"
                  )}
                />
                <span className="font-mono tabular-nums">Streak {session.streak}</span>
              </motion.div>
            </div>
          </div>

          {/* Concept & Difficulty Header Card */}
          <Card variant="glass" className="mb-6">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant="accent">
                    Concept {session.current_concept_index + 1} of {session.total_concepts}
                  </Badge>
                  {session.course_title ? (
                    <span className="text-caption text-muted-foreground">
                      {session.course_title}
                    </span>
                  ) : null}
                </div>
                <DifficultyMeter level={currentQuestion.difficulty} />
              </div>
              <CardTitle className="pt-1 text-h2">
                {currentQuestion.concept_title}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between text-caption text-muted-foreground mb-1.5">
                <span>
                  Question {currentQuestion.question_number} of up to {currentQuestion.max_questions}
                </span>
                <span>Adapts live to your answers</span>
              </div>
              <ProgressBar value={conceptProgressPct} />
            </CardContent>
          </Card>

          {/* Active Question Card */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentQuestion.id}
              initial={{ opacity: 0, y: 12 }}
              animate={
                lastFeedback && !lastFeedback.correct
                  ? { opacity: 1, y: 0, x: [0, -5, 5, -3, 3, 0] }
                  : { opacity: 1, y: 0, x: 0 }
              }
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.28, ease: "easeOut" }}
            >
              <Card
                variant="glass"
                className={cn(
                  "relative overflow-hidden transition-all duration-300",
                  lastFeedback?.correct &&
                    "border-accent-violet/70 shadow-[0_0_32px_-6px_rgba(124,58,237,0.55)]"
                )}
              >
                {/* Violet/Blue Celebration Burst on Correct Answer */}
                <AnimatePresence>
                  {lastFeedback?.correct ? (
                    <motion.div
                      initial={{ opacity: 0.7, scale: 0.75 }}
                      animate={{ opacity: 0, scale: 1.5 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.65, ease: "easeOut" }}
                      className="pointer-events-none absolute inset-0 bg-gradient-to-br from-accent-violet/25 via-accent-blue/20 to-transparent"
                    />
                  ) : null}
                </AnimatePresence>

                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-caption font-medium text-purple-300">
                      Difficulty {currentQuestion.difficulty}/5
                    </span>
                    <Badge variant="outline">
                      {currentQuestion.question_type === "code_output" ? (
                        <span className="inline-flex items-center gap-1">
                          <Code2 className="h-3 w-3" />
                          Code Output
                        </span>
                      ) : (
                        "MCQ"
                      )}
                    </Badge>
                  </div>
                  <CardTitle className="pt-2 text-h3 leading-relaxed whitespace-pre-wrap">
                    {currentQuestion.question_text}
                  </CardTitle>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="grid gap-2.5">
                    {currentQuestion.options.map((option) => {
                      const isSelected = selectedOption === option;
                      const isCorrectOption =
                        lastFeedback &&
                        option.trim().toLowerCase() ===
                          lastFeedback.correct_answer.trim().toLowerCase();
                      const isWrongSelected =
                        lastFeedback && isSelected && !lastFeedback.correct;

                      return (
                        <motion.button
                          key={option}
                          type="button"
                          disabled={Boolean(lastFeedback)}
                          whileHover={
                            lastFeedback || prefersReducedMotion ? undefined : { x: 2 }
                          }
                          whileTap={
                            lastFeedback || prefersReducedMotion
                              ? undefined
                              : { scale: 0.99 }
                          }
                          transition={
                            prefersReducedMotion ? { duration: 0 } : SNAPPY_SPRING
                          }
                          onClick={() => setSelectedOption(option)}
                          className={cn(
                            "w-full rounded-md border px-4 py-3 text-left text-body transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-violet/60",
                            lastFeedback
                              ? isCorrectOption
                                ? "border-accent-blue bg-accent-blue/20 text-foreground"
                                : isWrongSelected
                                ? "border-amber-400/60 bg-amber-500/10 text-amber-100"
                                : "border-border bg-surface-elevated/60 text-muted-foreground opacity-70"
                              : isSelected
                              ? "border-accent-violet bg-accent-violet/20 text-foreground shadow-glow"
                              : "border-border-strong bg-surface-elevated text-muted-foreground hover:border-accent-violet/50 hover:text-foreground"
                          )}
                        >
                          {option}
                        </motion.button>
                      );
                    })}
                  </div>

                  {/* Per-Question Feedback Banner */}
                  <AnimatePresence>
                    {lastFeedback ? (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.22 }}
                        className={cn(
                          "rounded-lg border p-4 space-y-2",
                          lastFeedback.correct
                            ? "border-accent-violet/50 bg-gradient-to-r from-accent-violet/15 to-accent-blue/15 text-purple-100"
                            : "border-amber-400/40 bg-amber-500/10 text-amber-100"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 font-semibold text-body">
                            {lastFeedback.correct ? (
                              <>
                                <CheckCircle2 className="h-4 w-4 text-accent-blue" />
                                <span>Spot on! +{lastFeedback.xp_awarded} XP</span>
                              </>
                            ) : (
                              <>
                                <Lightbulb className="h-4 w-4 text-amber-300" />
                                <span>Almost — here&apos;s why</span>
                              </>
                            )}
                          </div>
                          {!pendingSummary && pendingNextQuestion ? (
                            <Badge variant="outline" className="text-[11px]">
                              Next: L{lastFeedback.next_difficulty}
                            </Badge>
                          ) : null}
                        </div>

                        {!lastFeedback.correct ? (
                          <p className="text-caption text-amber-200/90">
                            Correct answer:{" "}
                            <span className="font-semibold text-foreground">
                              {lastFeedback.correct_answer}
                            </span>
                          </p>
                        ) : null}

                        <p className="text-caption text-muted-foreground">
                          {lastFeedback.explanation}
                        </p>

                        {!lastFeedback.correct && currentQuestion ? (
                          <ConceptResources
                            key={currentQuestion.id}
                            conceptId={currentQuestion.concept_id}
                            conceptTitle={currentQuestion.concept_title}
                            compact
                          />
                        ) : null}
                      </motion.div>
                    ) : null}
                  </AnimatePresence>

                  {answerError ? (
                    <div
                      role="alert"
                      className="rounded-md border border-status-danger/40 bg-status-danger/10 px-4 py-3 text-caption text-status-danger"
                    >
                      {answerError}
                    </div>
                  ) : null}
                </CardContent>

                <CardFooter className="flex justify-end border-t border-border pt-4">
                  {!lastFeedback ? (
                    <Button
                      variant="primary"
                      size="lg"
                      disabled={!selectedOption || submittingAnswer}
                      onClick={handleSubmitAnswer}
                    >
                      {submittingAnswer ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Checking...
                        </>
                      ) : (
                        "Lock In Answer"
                      )}
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      size="lg"
                      onClick={advanceAfterFeedback}
                    >
                      {pendingSummary ? "View Session Summary" : "Continue"}
                    </Button>
                  )}
                </CardFooter>
              </Card>
            </motion.div>
          </AnimatePresence>

          {/* Mid-Session Celebratory Level-Up Modal (reusing Learning Twin transition language) */}
          <Dialog
            open={Boolean(levelUpModal)}
            onOpenChange={(open) => {
              if (!open) advanceAfterFeedback();
            }}
          >
            <DialogContent>
              <DialogHeader>
                <div className="flex items-center gap-2 text-caption font-semibold text-purple-200">
                  <Sparkles className="h-4 w-4 text-accent-violet" />
                  Milestone Unlocked
                </div>
                <DialogTitle>Concept Mastery Leveled Up!</DialogTitle>
                <DialogDescription>
                  Your adaptive performance pushed this concept into a higher mastery tier.
                </DialogDescription>
              </DialogHeader>

              {levelUpModal ? (
                <MasteryTransitionCard
                  title={levelUpModal.concept_title}
                  subtitle={`Adaptive Level ${levelUpModal.mastery_level}/5`}
                  fromStatus={levelUpModal.from_status}
                  toStatus={levelUpModal.to_status}
                  newScore={levelUpModal.new_score}
                  className="my-2"
                />
              ) : null}

              <DialogFooter>
                <Button variant="primary" onClick={advanceAfterFeedback}>
                  {pendingSummary ? "See Session Summary" : "Continue Diagnostic"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </PageContent>
      </main>
    );
  }

  // 3. Adaptive Diagnostic Hub / Catalog View
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <PageContent>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Badge variant="accent">Adaptive practice</Badge>
            <h1 className="mt-2 text-h1 text-foreground">
              Choose what to practice
            </h1>
            <p className="text-body text-muted-foreground">
              Questions adjust to your answers as you go. Build a streak, earn
              XP, and watch your understanding grow.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((idx) => (
              <Card key={idx} variant="glass" className="flex flex-col justify-between">
                <CardHeader className="space-y-3">
                  <Skeleton className="h-5 w-24 rounded-full" />
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                </CardHeader>
                <CardContent className="space-y-2">
                  <Skeleton className="h-6 w-32 rounded-full" />
                  <Skeleton className="h-6 w-40 rounded-full" />
                </CardContent>
                <CardFooter>
                  <Skeleton className="h-10 w-full" />
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : loadError ? (
          <Card className="mt-8 border-status-danger/40 bg-status-danger/[0.08]" role="alert">
            <CardContent className="p-6 space-y-3">
              <div className="flex items-center gap-2 text-status-danger">
                <AlertTriangle className="h-5 w-5 shrink-0" />
                <p className="text-body font-medium">{loadError}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button variant="secondary" size="sm" onClick={loadCatalog}>
                  Try again
                </Button>
                {loadError.includes("401") || loadError.includes("token") ? (
                  <Button variant="primary" size="sm" asChild>
                    <Link href="/login?redirectedFrom=/assessments">Sign in</Link>
                  </Button>
                ) : null}
              </div>
            </CardContent>
          </Card>
        ) : catalog.length === 0 ? (
          <Card className="mt-8 border-dashed border-border-strong bg-surface-elevated/40">
            <CardContent className="p-8 text-center space-y-3">
              <ClipboardCheck className="mx-auto h-10 w-10 text-muted-foreground" />
              <p className="text-h3 text-foreground font-semibold">
                No practice topics available yet
              </p>
              <p className="text-body text-muted-foreground max-w-md mx-auto">
                New courses and practice topics will appear here when they&apos;re
                ready.
              </p>
              <Button variant="secondary" size="sm" onClick={loadCatalog} className="mt-2">
                Refresh courses
              </Button>
            </CardContent>
          </Card>
        ) : (
          <ContentGrid className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {catalog.map((course) => {
              const masteredCount = course.concepts.filter(
                (c) => c.status === "mastered"
              ).length;
              const isStartingCourse = startingId === `course:${course.id}`;

              return (
                <ContentGridItem key={course.id} className="h-full">
                <Card
                  variant="glass"
                  interactive
                  className="flex h-full flex-col justify-between"
                >
                  <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant="outline" className="capitalize">
                        {course.difficulty}
                      </Badge>
                      <Badge variant="accent">
                        {masteredCount}/{course.concepts.length} mastered
                      </Badge>
                    </div>
                    <CardTitle className="pt-2">{course.title}</CardTitle>
                    {course.description ? (
                      <CardDescription className="line-clamp-2">
                        {course.description}
                      </CardDescription>
                    ) : null}
                  </CardHeader>

                  <CardContent className="space-y-3">
                    <p className="text-caption font-medium text-muted-foreground">
                      Pick one topic or practice the full course:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {course.concepts.map((concept) => {
                        const style = STATUS_STYLE[concept.status];
                        const isStartingConcept = startingId === `concept:${concept.id}`;
                        return (
                          <button
                            key={concept.id}
                            type="button"
                            disabled={Boolean(startingId)}
                            onClick={() =>
                              startDiagnostic({
                                key: `concept:${concept.id}`,
                                courseId: course.id,
                                conceptIds: [concept.id],
                              })
                            }
                            title={`Start adaptive diagnostic for ${concept.title}`}
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-transform hover:scale-[1.03] disabled:opacity-50",
                              style.pill
                            )}
                          >
                            {isStartingConcept ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <StatusIcon
                                status={concept.status}
                                className={cn("h-3 w-3", style.iconColor)}
                              />
                            )}
                            <span>{concept.title}</span>
                          </button>
                        );
                      })}
                    </div>
                  </CardContent>

                  <CardFooter>
                    <Button
                      variant="primary"
                      size="md"
                      className="w-full"
                      disabled={Boolean(startingId)}
                      onClick={() =>
                        startDiagnostic({
                          key: `course:${course.id}`,
                          courseId: course.id,
                        })
                      }
                    >
                      {isStartingCourse ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Starting practice...
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4" />
                          Start practice
                        </>
                      )}
                    </Button>
                  </CardFooter>
                </Card>
                </ContentGridItem>
              );
            })}
          </ContentGrid>
        )}
      </PageContent>
    </main>
  );
}
