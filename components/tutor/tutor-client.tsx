"use client";

import { useState, useRef, useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { GENTLE_EASE, SNAPPY_SPRING } from "@/lib/motion";
import {
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  Loader2,
  Send,
  User,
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
  Input,
  Skeleton,
  Textarea,
} from "@/components/ui";
import { PageContent } from "@/components/shared/page-transition";
import { MarkdownRenderer } from "@/components/tutor/markdown-renderer";
import { API_BASE_URL, apiFetch, getAuthHeaders } from "@/lib/api";
import { cn } from "@/lib/utils";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

interface PracticeQuestion {
  id: string;
  type: "mcq" | "code";
  concept: string;
  question: string;
  options: string[];
  answer: string;
  explanation: string;
}

interface TutorClientProps {
  initialTopic: string;
  availableTopics: string[];
}

function buildOfflineTutorReply(question: string, topic: string): string {
  const cleanTopic = topic.trim() || "Computer Science Fundamentals";
  return [
    `### ${cleanTopic} — Structured Breakdown`,
    "",
    `You asked: *"${question}"*`,
    "",
    `1. **Core intuition:** Break **${cleanTopic}** into its invariant properties, base cases, and state transitions before optimizing.`,
    `2. **Complexity & trade-offs:** Compare time vs. auxiliary space on worst-case inputs rather than average-case assumptions.`,
    "",
    "```python",
    `# Quick mental model template for ${cleanTopic}`,
    "def solve(state):",
    "    if is_base_case(state):",
    "        return base_value(state)",
    "    return combine(solve(next_state) for next_state in transitions(state))",
    "```",
    "",
    "**Next step:** Click **Generate practice questions** on the right to test your understanding with targeted drills.",
  ].join("\n");
}

function buildOfflinePracticeQuestions(
  topic: string,
  difficulty: "beginner" | "intermediate" | "advanced"
): PracticeQuestion[] {
  const cleanTopic = topic.trim() || "Computer Science Fundamentals";
  return [
    {
      id: `offline-1-${Date.now()}`,
      type: "mcq",
      concept: cleanTopic,
      question: `At the ${difficulty} level, what is the primary invariant to verify first when designing a solution for ${cleanTopic}?`,
      options: [
        "Base cases and boundary conditions",
        "Syntax formatting and variable naming",
        "Hardware cache line alignment",
        "UI rendering frame rate",
      ],
      answer: "Base cases and boundary conditions",
      explanation:
        "Verifying base cases and boundary invariants prevents infinite recursion, off-by-one errors, and invalid state transitions.",
    },
    {
      id: `offline-2-${Date.now()}`,
      type: "mcq",
      concept: cleanTopic,
      question: `Which diagnostic signal best indicates you have mastered ${cleanTopic}?`,
      options: [
        "Memorizing one boilerplate snippet",
        "Explaining time/space trade-offs and edge cases under constraints",
        "Skipping prerequisite concepts",
        "Avoiding worst-case input analysis",
      ],
      answer: "Explaining time/space trade-offs and edge cases under constraints",
      explanation:
        "True mastery means reasoning about complexity, invariants, and edge cases across unfamiliar problem variants.",
    },
    {
      id: `offline-3-${Date.now()}`,
      type: "code",
      concept: cleanTopic,
      question: `Write a concise invariant check or base-case guard you would place at the top of a ${cleanTopic} helper function.`,
      options: [],
      answer: "if not input_data: return default_result",
      explanation:
        "An explicit guard clause handles empty or degenerate inputs immediately before any recursive or iterative work.",
    },
  ];
}

export function TutorClient({
  initialTopic,
  availableTopics,
}: TutorClientProps) {
  const [topic, setTopic] = useState(
    initialTopic || availableTopics[0] || "Binary Trees"
  );
  const [difficulty, setDifficulty] = useState<
    "beginner" | "intermediate" | "advanced"
  >("intermediate");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [offlineMode, setOfflineMode] = useState(false);

  const [practiceQuestions, setPracticeQuestions] = useState<
    PracticeQuestion[]
  >([]);
  const [isGeneratingQuestions, setIsGeneratingQuestions] = useState(false);
  const [questionsError, setQuestionsError] = useState<string | null>(null);
  const [selectedOptions, setSelectedOptions] = useState<
    Record<string, string>
  >({});
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const prefersReducedMotion = useReducedMotion();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const streamQueueRef = useRef<string>("");
  const streamDoneRef = useRef<boolean>(false);
  const drainTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (drainTimerRef.current) {
        clearInterval(drainTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  function startTokenDrain(assistantId: string) {
    streamDoneRef.current = false;
    streamQueueRef.current = "";

    if (drainTimerRef.current) {
      clearInterval(drainTimerRef.current);
    }

    drainTimerRef.current = setInterval(() => {
      const queue = streamQueueRef.current;
      if (queue.length > 0) {
        // Adaptive chunk size so fast streams stay smooth without lagging behind
        const stepSize = prefersReducedMotion
          ? queue.length
          : queue.length > 160
          ? 12
          : queue.length > 60
          ? 5
          : 3;
        const slice = queue.slice(0, stepSize);
        streamQueueRef.current = queue.slice(stepSize);

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: m.content + slice } : m
          )
        );
      } else if (streamDoneRef.current) {
        if (drainTimerRef.current) {
          clearInterval(drainTimerRef.current);
          drainTimerRef.current = null;
        }
        setIsStreaming(false);
      }
    }, 18);
  }

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;

    setChatError(null);
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
    };
    const assistantId = `assistant-${Date.now()}`;
    const nextMessages = [...messages, userMsg];

    setMessages([
      ...nextMessages,
      { id: assistantId, role: "assistant", content: "" },
    ]);
    setInput("");
    setIsStreaming(true);
    startTokenDrain(assistantId);

    try {
      const headers = await getAuthHeaders();
      const response = await fetch(`${API_BASE_URL}/api/chat`, {
        method: "POST",
        credentials: "include",
        headers,
        body: JSON.stringify({
          messages: nextMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          topic: topic || undefined,
          stream: true,
        }),
      });

      if (!response.ok) {
        if (response.status === 401 && typeof window !== "undefined") {
          window.location.href = "/api/auth/logout";
        }
        if (response.status === 503 || response.status === 502) {
          setOfflineMode(true);
          const fallbackReply = buildOfflineTutorReply(trimmed, topic);
          if (prefersReducedMotion) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, content: fallbackReply } : m
              )
            );
            setIsStreaming(false);
          } else {
            streamQueueRef.current += fallbackReply;
            streamDoneRef.current = true;
          }
          return;
        }
        let detail = `Chat request failed (${response.status})`;
        try {
          const errJson = await response.json();
          if (errJson?.detail) detail = errJson.detail;
        } catch {
          // ignore
        }
        throw new Error(detail);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("Streaming response body unavailable");
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const payload = line.slice(6).trim();
          if (!payload || payload === "[DONE]") continue;

          try {
            const parsed = JSON.parse(payload);
            if (parsed.error) {
              throw new Error(parsed.error);
            }
            if (parsed.text) {
              if (prefersReducedMotion) {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId
                      ? { ...m, content: m.content + parsed.text }
                      : m
                  )
                );
              } else {
                streamQueueRef.current += parsed.text;
              }
            }
          } catch (err) {
            if (err instanceof SyntaxError) continue;
            throw err;
          }
        }
      }

      const trailing = buffer.trim();
      if (trailing.startsWith("data: ")) {
        const payload = trailing.slice(6).trim();
        if (payload && payload !== "[DONE]") {
          try {
            const parsed = JSON.parse(payload);
            if (parsed.error) {
              throw new Error(parsed.error);
            }
            if (parsed.text) {
              if (prefersReducedMotion) {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId
                      ? { ...m, content: m.content + parsed.text }
                      : m
                  )
                );
              } else {
                streamQueueRef.current += parsed.text;
              }
            }
          } catch (err) {
            if (!(err instanceof SyntaxError)) throw err;
          }
        }
      }
      streamDoneRef.current = true;
      if (prefersReducedMotion || streamQueueRef.current.length === 0) {
        if (drainTimerRef.current) {
          clearInterval(drainTimerRef.current);
          drainTimerRef.current = null;
        }
        setIsStreaming(false);
      }
    } catch (err) {
      if (drainTimerRef.current) {
        clearInterval(drainTimerRef.current);
        drainTimerRef.current = null;
      }
      streamQueueRef.current = "";
      streamDoneRef.current = true;
      const msg =
        err instanceof Error ? err.message : "Failed to reach AI Tutor";
      if (
        msg.includes("503") ||
        msg.includes("GEMINI_API_KEY") ||
        msg.includes("Gemini API error") ||
        msg.includes("Failed to reach") ||
        msg.includes("Failed to fetch")
      ) {
        setOfflineMode(true);
        const fallbackReply = buildOfflineTutorReply(trimmed, topic);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: fallbackReply } : m
          )
        );
      } else {
        setChatError(msg);
        setMessages((prev) => prev.filter((m) => m.id !== assistantId || m.content.length > 0));
      }
      setIsStreaming(false);
    }
  }

  async function handleGeneratePracticeQuestions() {
    if (isGeneratingQuestions) return;
    setQuestionsError(null);
    setIsGeneratingQuestions(true);
    setSelectedOptions({});
    setRevealedIds({});

    try {
      const data = await apiFetch<{
        topic: string;
        questions: PracticeQuestion[];
      }>("/api/chat/practice-questions", {
        method: "POST",
        body: JSON.stringify({
          topic: topic.trim() || "Computer Science Fundamentals",
          difficulty,
          count: 3,
        }),
      });
      setPracticeQuestions(data.questions || []);
    } catch (err) {
      const status = (err as { status?: number })?.status;
      const msg = err instanceof Error ? err.message : "Failed to generate practice questions";
      if (
        status === 502 ||
        status === 503 ||
        msg.includes("GEMINI_API_KEY") ||
        msg.includes("Gemini API") ||
        msg.includes("502") ||
        msg.includes("503")
      ) {
        setOfflineMode(true);
        setPracticeQuestions(buildOfflinePracticeQuestions(topic, difficulty));
      } else {
        setQuestionsError(msg);
      }
    } finally {
      setIsGeneratingQuestions(false);
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <PageContent>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant={offlineMode ? "warning" : "accent"}>
                {offlineMode ? "Offline mode" : "Tutor online"}
              </Badge>
            </div>
            <h1 className="mt-2 text-h1 text-foreground">
              Let&apos;s work through it.
            </h1>
            <p className="text-body text-muted-foreground">
              Ask a question, explore an explanation, then try a few practice
              problems.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="primary"
              size="md"
              onClick={handleGeneratePracticeQuestions}
              disabled={isGeneratingQuestions}
            >
              {isGeneratingQuestions ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ClipboardCheck className="h-4 w-4" strokeWidth={1.6} />
              )}
              Create a practice set
            </Button>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          {/* Chat Panel */}
          <Card variant="glass" spotlight className="lg:col-span-2 flex flex-col">
            <BorderBeam size={80} duration={7} delay={0.2} />
            <CardHeader className="border-b border-border pb-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <Bot className="h-5 w-5 text-accent-primary" strokeWidth={1.6} />
                  <CardTitle>Your conversation</CardTitle>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="Focus topic..."
                    aria-label="Focus topic"
                    className="h-8 w-full sm:w-44 text-caption"
                  />
                  <div
                    role="group"
                    aria-label="Difficulty"
                    className="inline-flex items-center rounded-md border border-border-strong bg-surface p-0.5"
                  >
                    {(["beginner", "intermediate", "advanced"] as const).map(
                      (lvl) => {
                        const active = difficulty === lvl;
                        return (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() => setDifficulty(lvl)}
                            className={cn(
                              "relative isolate rounded-[5px] px-2.5 py-1 text-caption capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-violet/60",
                              active
                                ? "text-foreground font-medium"
                                : "text-muted-foreground hover:text-foreground"
                            )}
                          >
                            {active ? (
                              <motion.span
                                layoutId="tutor-difficulty-pill"
                                transition={
                                  prefersReducedMotion
                                    ? { duration: 0 }
                                    : SNAPPY_SPRING
                                }
                                className="absolute inset-0 -z-10 rounded-[5px] bg-surface-elevated border border-border-strong shadow-sm"
                              />
                            ) : null}
                            {lvl}
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>
              </div>
              {availableTopics.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {availableTopics.slice(0, 6).map((t) => {
                    const isActive = topic === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTopic(t)}
                        className={cn(
                          "relative isolate rounded-md border px-2.5 py-0.5 text-caption transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary/60",
                          isActive
                            ? "border-accent-primary/40 text-accent-primary"
                            : "border-border bg-surface-elevated text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {isActive ? (
                          <motion.span
                            layoutId="tutor-topic-pill"
                            transition={
                              prefersReducedMotion ? { duration: 0 } : SNAPPY_SPRING
                            }
                            className="absolute inset-0 -z-10 rounded-md bg-accent-primary/10"
                          />
                        ) : null}
                        {t}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </CardHeader>

            <CardContent className="flex flex-1 flex-col p-4 sm:p-6">
              <div
                ref={scrollRef}
                className="flex-1 min-h-[340px] max-h-[500px] space-y-4 overflow-y-auto pr-1"
              >
                {messages.length === 0 ? (
                  <div className="flex h-full min-h-[280px] flex-col items-center justify-center text-center space-y-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-border-strong bg-surface-elevated">
                      <Bot className="h-6 w-6 text-accent-primary" strokeWidth={1.6} />
                    </div>
                    <div className="max-w-md space-y-1">
                      <p className="text-h3 text-foreground">
                        What would you like to understand about {topic}?
                      </p>
                      <p className="text-caption text-muted-foreground">
                        Ask a question and your tutor will work through it with
                        examples and code when useful.
                      </p>
                    </div>
                  </div>
                ) : (
                  <AnimatePresence initial={false}>
                    {messages.map((msg) => (
                      <motion.div
                        key={msg.id}
                        initial={
                          prefersReducedMotion
                            ? false
                            : { opacity: 0, y: 10, scale: 0.985 }
                        }
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : { duration: 0.24, ease: GENTLE_EASE }
                        }
                        className={cn(
                          "flex gap-3",
                          msg.role === "user" ? "justify-end" : "justify-start"
                        )}
                      >
                        {msg.role === "assistant" ? (
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border-strong bg-surface-elevated text-accent-primary">
                            <Bot className="h-4 w-4" strokeWidth={1.6} />
                          </div>
                        ) : null}

                        <div
                          className={cn(
                            "max-w-[88%] rounded-lg px-4 py-3",
                            msg.role === "user"
                              ? "bg-accent-violet/25 border border-accent-violet/40 text-foreground"
                              : "bg-surface-elevated border border-border text-foreground"
                          )}
                        >
                          {msg.role === "assistant" ? (
                            msg.content ? (
                              <MarkdownRenderer content={msg.content} />
                            ) : (
                              <span className="inline-flex items-center gap-2 text-caption text-muted-foreground">
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Thinking...
                              </span>
                            )
                          ) : (
                            <p className="text-body whitespace-pre-wrap">
                              {msg.content}
                            </p>
                          )}
                        </div>

                        {msg.role === "user" ? (
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border-strong bg-surface-elevated text-foreground">
                            <User className="h-4 w-4" />
                          </div>
                        ) : null}
                      </motion.div>
                    ))}
                  </AnimatePresence>
                )}
              </div>

              {chatError ? (
                <div
                  role="alert"
                  className="mt-3 rounded-md border border-status-danger/40 bg-status-danger/10 px-3 py-2 text-caption text-status-danger"
                >
                  {chatError}
                </div>
              ) : null}

              <form
                onSubmit={handleSendMessage}
                className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"
              >
                <div className="flex-1">
                  <Textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={`Ask a question about ${topic}...`}
                    rows={2}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSendMessage(e);
                      }
                    }}
                  />
                </div>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={isStreaming || !input.trim()}
                  className="shrink-0"
                >
                  {isStreaming ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  Send
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Practice Questions Panel */}
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Practice Questions</CardTitle>
                <CardDescription>
                  Structured drills generated for{" "}
                  <span className="text-foreground font-medium">{topic}</span>
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {questionsError ? (
                  <div
                    role="alert"
                    className="rounded-md border border-status-danger/40 bg-status-danger/10 px-3 py-2 text-caption text-status-danger"
                  >
                    {questionsError}
                  </div>
                ) : null}

                {isGeneratingQuestions ? (
                  <div className="space-y-3">
                    {[0, 1].map((idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-border bg-surface-elevated p-4 space-y-2.5"
                      >
                        <div className="flex justify-between">
                          <Skeleton className="h-5 w-24 rounded-full" />
                          <Skeleton className="h-5 w-12 rounded-full" />
                        </div>
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-9 w-full" />
                        <Skeleton className="h-9 w-full" />
                      </div>
                    ))}
                  </div>
                ) : practiceQuestions.length === 0 ? (
                  <div className="rounded-md border border-border bg-surface-elevated p-4 text-center space-y-2">
                    <p className="text-caption text-muted-foreground">
                      Create a short practice set for {topic} when you&apos;re
                      ready.
                    </p>
                  </div>
                ) : (
                  practiceQuestions.map((pq, idx) => {
                    const selected = selectedOptions[pq.id];
                    const revealed = Boolean(revealedIds[pq.id]);

                    return (
                      <Card key={pq.id || idx} variant="elevated">
                        <CardHeader className="p-4 pb-2">
                          <div className="flex items-center justify-between gap-2">
                            <Badge variant="accent">{pq.concept}</Badge>
                            <Badge variant="outline" className="capitalize">
                              {pq.type === "mcq" ? "MCQ" : "Code"}
                            </Badge>
                          </div>
                          <p className="pt-2 text-body font-medium text-foreground">
                            {idx + 1}. {pq.question}
                          </p>
                        </CardHeader>
                        <CardContent className="p-4 pt-2 space-y-2">
                          {pq.type === "mcq" && pq.options.length > 0 ? (
                            <div className="space-y-1.5">
                              {pq.options.map((opt) => {
                                const isSelected = selected === opt;
                                const isCorrect =
                                  revealed && opt === pq.answer;
                                const isWrong =
                                  revealed && isSelected && opt !== pq.answer;

                                return (
                                  <button
                                    key={opt}
                                    type="button"
                                    onClick={() =>
                                      setSelectedOptions((prev) => ({
                                        ...prev,
                                        [pq.id]: opt,
                                      }))
                                    }
                                    className={cn(
                                      "w-full rounded-md border px-3 py-2 text-left text-caption transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-violet/60",
                                      isCorrect
                                        ? "border-status-success/60 bg-status-success/15 text-emerald-200"
                                        : isWrong
                                        ? "border-status-danger/60 bg-status-danger/15 text-red-200"
                                        : isSelected
                                        ? "border-accent-violet/60 bg-accent-violet/20 text-foreground"
                                        : "border-border bg-surface text-muted-foreground hover:text-foreground"
                                    )}
                                  >
                                    {opt}
                                  </button>
                                );
                              })}
                            </div>
                          ) : null}

                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              setRevealedIds((prev) => ({
                                ...prev,
                                [pq.id]: !prev[pq.id],
                              }))
                            }
                            className="px-0 text-accent-primary"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            {revealed ? "Hide answer" : "Check answer"}
                          </Button>

                          {revealed ? (
                            <div className="rounded-md border border-border bg-surface p-3 space-y-1">
                              <div className="flex items-center gap-1.5 text-caption font-medium text-emerald-300">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Answer: {pq.answer}
                              </div>
                              <p className="text-caption text-muted-foreground">
                                {pq.explanation}
                              </p>
                            </div>
                          ) : null}
                        </CardContent>
                      </Card>
                    );
                  })
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </PageContent>
    </main>
  );
}
