"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Background,
  BackgroundVariant,
  Controls,
  MarkerType,
  MiniMap,
  ReactFlow,
  type Edge,
  type NodeMouseHandler,
  type OnNodeDrag,
  type ReactFlowInstance,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { SNAPPY_SPRING } from "@/lib/motion";
import {
  AlertTriangle,
  BookOpen,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Network,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Skeleton } from "@/components/ui";
import { PageContent } from "@/components/shared/page-transition";
import { ConceptResources } from "@/components/resources/concept-resources";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/utils";
import { ConceptNode, type ConceptFlowNode } from "./concept-node";
import { computeDagrePositions, getPrerequisiteChain } from "./layout";
import type {
  KnowledgeGraphNodeData,
  KnowledgeGraphResponse,
  MasteryStatus,
  RecommendationResponse,
} from "./types";

const SNAPSHOT_KEY = "learnova_kg_mastery_snapshot";
const NODE_TYPES = { concept: ConceptNode };

const STATUS_BADGE_VARIANT: Record<
  MasteryStatus,
  "success" | "accent" | "warning" | "outline"
> = {
  mastered: "success",
  improving: "accent",
  weak: "warning",
  not_assessed: "outline",
};

const STATUS_LABEL: Record<MasteryStatus, string> = {
  mastered: "Mastered",
  improving: "Improving",
  weak: "Weak",
  not_assessed: "Not assessed",
};

export function KnowledgeGraphClient({ userKey = "anon" }: { userKey?: string }) {
  const prefersReducedMotion = useReducedMotion();
  const snapshotKey = `${SNAPSHOT_KEY}:${userKey}`;
  const [graph, setGraph] = useState<KnowledgeGraphResponse | null>(null);
  const [recommendation, setRecommendation] = useState<RecommendationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [recLoading, setRecLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [recError, setRecError] = useState<string | null>(null);

  const [selectedCourseId, setSelectedCourseId] = useState<string>("all");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [transitions, setTransitions] = useState<Record<string, MasteryStatus>>({});
  const [dragPositions, setDragPositions] = useState<
    Record<string, { x: number; y: number }>
  >({});
  const [rfInstance, setRfInstance] = useState<ReactFlowInstance<ConceptFlowNode, Edge> | null>(null);
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadGraph = useCallback(async (showSpinner = false): Promise<boolean> => {
    if (showSpinner) setLoading(true);
    setError(null);
    let statusChanged = false;
    try {
      const data = await apiFetch<KnowledgeGraphResponse>("/api/knowledge-graph");

      // Compare against previous session snapshot to animate mastery transitions
      try {
        const rawPrev = sessionStorage.getItem(snapshotKey);
        if (rawPrev) {
          const prevMap = JSON.parse(rawPrev) as Record<string, MasteryStatus>;
          const nextTransitions: Record<string, MasteryStatus> = {};
          for (const node of data.nodes) {
            const prevStatus = prevMap[node.id];
            if (prevStatus && prevStatus !== node.status) {
              nextTransitions[node.id] = prevStatus;
            }
          }
          if (Object.keys(nextTransitions).length > 0) {
            statusChanged = true;
            setTransitions(nextTransitions);
            if (transitionTimerRef.current) {
              clearTimeout(transitionTimerRef.current);
            }
            transitionTimerRef.current = setTimeout(() => {
              setTransitions({});
              transitionTimerRef.current = null;
            }, 4000);
          }
        }
        const snapshot: Record<string, MasteryStatus> = {};
        for (const node of data.nodes) {
          snapshot[node.id] = node.status;
        }
        sessionStorage.setItem(snapshotKey, JSON.stringify(snapshot));
      } catch {
        // Ignore storage errors in restricted environments
      }

      setGraph(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load knowledge graph");
    } finally {
      setLoading(false);
    }
    return statusChanged;
  }, [snapshotKey]);

  const loadRecommendation = useCallback(async (courseId: string) => {
    setRecLoading(true);
    setRecError(null);
    try {
      const qs = courseId !== "all" ? `?course_id=${encodeURIComponent(courseId)}` : "";
      const rec = await apiFetch<RecommendationResponse>(`/api/recommendation${qs}`);
      setRecommendation(rec);
    } catch (err) {
      setRecError(
        err instanceof Error ? err.message : "Failed to generate AI recommendation"
      );
    } finally {
      setRecLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGraph(true);
  }, [loadGraph]);

  useEffect(() => {
    loadRecommendation(selectedCourseId);
  }, [loadRecommendation, selectedCourseId]);

  // Live sync when returning from Assessment Center or another tab
  useEffect(() => {
    const onFocus = async () => {
      const changed = await loadGraph(false);
      if (changed) {
        loadRecommendation(selectedCourseId);
      }
    };
    window.addEventListener("focus", onFocus);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel("learnova-mastery");
      channel.onmessage = () => {
        loadGraph(false);
        loadRecommendation(selectedCourseId);
      };
    }

    return () => {
      window.removeEventListener("focus", onFocus);
      channel?.close();
    };
  }, [loadGraph, loadRecommendation, selectedCourseId]);

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current) {
        clearTimeout(transitionTimerRef.current);
      }
    };
  }, []);

  const courses = useMemo(() => {
    if (!graph) return [];
    const seen = new Map<string, string>();
    for (const node of graph.nodes) {
      if (!seen.has(node.course_id)) {
        seen.set(node.course_id, node.course_title);
      }
    }
    return Array.from(seen.entries()).map(([id, title]) => ({ id, title }));
  }, [graph]);

  const visibleNodes = useMemo(() => {
    if (!graph) return [];
    if (selectedCourseId === "all") return graph.nodes;
    return graph.nodes.filter((n) => n.course_id === selectedCourseId);
  }, [graph, selectedCourseId]);

  const visibleEdges = useMemo(() => {
    if (!graph) return [];
    const visibleIds = new Set(visibleNodes.map((n) => n.id));
    return graph.edges.filter(
      (e) => visibleIds.has(e.source) && visibleIds.has(e.target)
    );
  }, [graph, visibleNodes]);

  const selectedNode: KnowledgeGraphNodeData | null = useMemo(
    () => visibleNodes.find((n) => n.id === selectedNodeId) ?? null,
    [visibleNodes, selectedNodeId]
  );

  // Prerequisite chain highlighting when a weak node is clicked
  const prereqChain = useMemo(() => {
    if (!selectedNode || selectedNode.status !== "weak") {
      return null;
    }
    return getPrerequisiteChain(selectedNode.id, visibleNodes, visibleEdges);
  }, [selectedNode, visibleNodes, visibleEdges]);

  const positions = useMemo(
    () => computeDagrePositions(visibleNodes, visibleEdges, "LR"),
    [visibleNodes, visibleEdges]
  );

  const flowNodes: ConceptFlowNode[] = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return visibleNodes.map((node) => {
      const isSelected = node.id === selectedNodeId;
      const inChain = prereqChain ? prereqChain.highlightedNodeIds.has(node.id) : false;
      const matchesSearch = query ? (node.title.toLowerCase().includes(query) || (node.summary || "").toLowerCase().includes(query)) : true;
      const isDimmed = Boolean((prereqChain && !inChain) || (query && !matchesSearch));
      return {
        id: node.id,
        type: "concept",
        position: dragPositions[node.id] ?? positions[node.id] ?? { x: 0, y: 0 },
        data: {
          concept: node,
          isSelected,
          isHighlighted: Boolean((prereqChain && inChain && !isSelected) || (query && matchesSearch && !isSelected)),
          isDimmed,
          transitionFrom: transitions[node.id] ?? null,
        },
      };
    });
  }, [visibleNodes, positions, dragPositions, selectedNodeId, prereqChain, transitions, searchQuery]);

  const handleNodeDrag: OnNodeDrag<ConceptFlowNode> = useCallback((_, node) => {
    setDragPositions((prev) => ({
      ...prev,
      [node.id]: node.position,
    }));
  }, []);

  const flowEdges: Edge[] = useMemo(() => {
    return visibleEdges.map((edge) => {
      const isConnectedToSelected = Boolean(
        selectedNodeId && (edge.source === selectedNodeId || edge.target === selectedNodeId)
      );
      const isHighlighted = Boolean(
        (prereqChain && prereqChain.highlightedEdgeIds.has(edge.id)) || isConnectedToSelected
      );
      const isDimmed = Boolean(prereqChain && !isHighlighted);

      return {
        id: edge.id,
        source: edge.source,
        target: edge.target,
        animated: isHighlighted,
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: isHighlighted ? "var(--accent-violet)" : "#62718A",
          width: 18,
          height: 18,
        },
        style: {
          stroke: isHighlighted ? "var(--accent-blue)" : "rgba(164, 178, 200, 0.45)",
          strokeWidth: isHighlighted ? 2.6 : 1.6,
          opacity: isDimmed ? 0.14 : 1,
          transition: "opacity 250ms ease, stroke 250ms ease",
        },
      };
    });
  }, [visibleEdges, prereqChain, selectedNodeId]);

  const handleNodeClick: NodeMouseHandler<ConceptFlowNode> = useCallback((_, node) => {
    setSelectedNodeId((prev) => (prev === node.id ? null : node.id));
  }, []);

  const hasSelectedNode = Boolean(selectedNode);
  useEffect(() => {
    if (!rfInstance || visibleNodes.length === 0) return;
    const timer = setTimeout(() => {
      rfInstance.fitView({ padding: 0.24, duration: 300 });
    }, 80);
    return () => clearTimeout(timer);
  }, [rfInstance, selectedCourseId, visibleNodes.length, hasSelectedNode]);

  const displayedOverallMastery = useMemo(() => {
    if (!graph) return 0;
    if (selectedCourseId === "all") return graph.overall_mastery;
    const assessed = visibleNodes.filter(
      (n) => n.status !== "not_assessed" && n.mastery_score !== null
    );
    if (assessed.length === 0) return 0;
    const sum = assessed.reduce((acc, n) => acc + (n.mastery_score ?? 0), 0);
    return Math.round((sum / assessed.length) * 10) / 10;
  }, [graph, selectedCourseId, visibleNodes]);

  const statusCounts = useMemo(() => {
    const counts: Record<MasteryStatus, number> = {
      mastered: 0,
      improving: 0,
      weak: 0,
      not_assessed: 0,
    };
    for (const n of visibleNodes) {
      counts[n.status] += 1;
    }
    return counts;
  }, [visibleNodes]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <PageContent className="space-y-5">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-caption text-accent-blue">Learning Twin</p>
          <h1 className="mt-1 text-h1 text-foreground">A map of what you know</h1>
          <p className="mt-1 max-w-2xl text-body text-muted-foreground">
            See how ideas connect, track what you&apos;ve mastered, and find your next useful step.
          </p>
        </div>
      </header>
      {/* Top HUD: Overall Mastery + Status Legend + Controls */}
      <Card variant="glass" className="p-5 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-5">
            <div>
              <p className="text-caption font-medium text-muted-foreground">
                Overall Mastery
              </p>
              <div className="flex items-baseline gap-3 mt-1">
                <span className="font-mono text-5xl font-bold tracking-tight gradient-text tabular-nums">
                  {displayedOverallMastery.toFixed(0)}%
                </span>
                <span className="font-mono text-caption text-muted-foreground">
                  {visibleNodes.filter((n) => n.status !== "not_assessed").length} /{" "}
                  {visibleNodes.length} concepts assessed
                </span>
              </div>
            </div>
          </div>

          {/* 4-state legend */}
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-status-success/40 bg-status-success/10 px-3 py-1 text-caption text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-status-success" />
              Mastered ({statusCounts.mastered})
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-blue/40 bg-accent-blue/10 px-3 py-1 text-caption text-blue-300">
              <span className="h-2 w-2 rounded-full bg-accent-blue" />
              Improving ({statusCounts.improving})
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-status-danger/40 bg-status-danger/10 px-3 py-1 text-caption text-red-300">
              <span className="h-2 w-2 rounded-full bg-status-danger" />
              Weak ({statusCounts.weak})
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border-strong bg-surface px-3 py-1 text-caption text-muted-foreground">
              <span className="h-2 w-2 rounded-full bg-muted-foreground/60" />
              Not assessed ({statusCounts.not_assessed})
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                loadGraph(false);
                loadRecommendation(selectedCourseId);
              }}
              aria-label="Refresh knowledge graph"
            >
              <RefreshCw className="h-4 w-4" />
              Sync
            </Button>
          </div>
        </div>

        {/* Search & Course filter bar */}
        <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-border pt-4">
          {courses.length > 1 ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-caption text-muted-foreground mr-1">Course:</span>
              <button
                type="button"
                onClick={() => {
                  setSelectedCourseId("all");
                  setSelectedNodeId(null);
                }}
                className={cn(
                  "relative isolate rounded-full px-3.5 py-1.5 text-caption transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-violet/60",
                  selectedCourseId === "all"
                    ? "text-white"
                    : "bg-surface-elevated text-muted-foreground hover:text-foreground"
                )}
              >
                {selectedCourseId === "all" ? (
                  <motion.span
                    layoutId="kg-course-tab"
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
                  onClick={() => {
                    setSelectedCourseId(c.id);
                    setSelectedNodeId(null);
                  }}
                  className={cn(
                    "relative isolate rounded-full px-3.5 py-1.5 text-caption transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-violet/60",
                    selectedCourseId === c.id
                      ? "text-white"
                      : "bg-surface-elevated text-muted-foreground hover:text-foreground"
                  )}
                >
                  {selectedCourseId === c.id ? (
                    <motion.span
                      layoutId="kg-course-tab"
                      transition={prefersReducedMotion ? { duration: 0 } : SNAPPY_SPRING}
                      className="absolute inset-0 -z-10 rounded-full bg-brand-gradient shadow-glow"
                    />
                  ) : null}
                  {c.title}
                </button>
              ))}
            </div>
          ) : <div />}

          <div className="relative w-full sm:w-64 shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search concepts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-full border border-border bg-surface-elevated/80 pl-9 pr-3.5 py-1 text-caption text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-accent-violet"
            />
          </div>
        </div>
      </Card>

      {/* Prerequisite Chain Inline Banner when a Weak Node is clicked */}
      <AnimatePresence>
        {selectedNode && selectedNode.status === "weak" ? (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="glass-panel flex flex-col gap-3 rounded-lg border-status-danger/40 bg-status-danger/[0.08] px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-status-danger/20 text-status-danger">
                <AlertTriangle className="h-4 w-4" />
              </div>
              <p className="text-body text-foreground">
                {prereqChain?.primaryPrereq ? (
                  <>
                    <span className="font-semibold text-red-200">
                      Revise {prereqChain.primaryPrereq.title} before moving to{" "}
                      {selectedNode.title}.
                    </span>{" "}
                    <span className="text-muted-foreground">
                      Prerequisite chain highlighted below.
                    </span>
                  </>
                ) : (
                  <span className="font-semibold text-red-200">
                    {selectedNode.title} is a foundational weak concept — review it before advancing.
                  </span>
                )}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {prereqChain?.primaryPrereq ? (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setSelectedNodeId(prereqChain.primaryPrereq!.id)}
                >
                  Inspect {prereqChain.primaryPrereq.title}
                </Button>
              ) : null}
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setSelectedNodeId(null)}
              >
                Clear focus
              </Button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Main Workspace: Interactive Graph + Side Panel */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div
          className={cn(
            "relative h-[400px] sm:h-[540px] rounded-xl border border-border bg-surface/80 overflow-hidden shadow-surface transition-all",
            selectedNode ? "lg:col-span-8" : "lg:col-span-12"
          )}
        >
          {loading ? (
            <div className="flex h-full flex-col justify-between p-6">
              <div className="flex items-center justify-between">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-5 w-28" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 my-auto">
                <Skeleton className="h-24 w-full rounded-xl" />
                <Skeleton className="h-24 w-full rounded-xl" />
                <Skeleton className="h-24 w-full rounded-xl" />
              </div>
              <div className="flex items-center justify-between">
                <Skeleton className="h-8 w-24" />
                <Skeleton className="h-16 w-28" />
              </div>
            </div>
          ) : error ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
              <AlertTriangle className="h-8 w-8 text-status-danger" />
              <p className="text-body text-foreground">{error}</p>
              <Button variant="secondary" size="sm" onClick={() => loadGraph(true)}>
                Try again
              </Button>
            </div>
          ) : visibleNodes.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-violet/10 border border-accent-violet/20">
                <Network className="h-6 w-6 text-accent-violet" />
              </div>
              <h3 className="text-h3 font-semibold text-foreground">Interactive Knowledge Graph</h3>
              <p className="max-w-md text-caption text-muted-foreground">
                No active concepts found for this selection. Start a diagnostic track to seed your prerequisite learning twin.
              </p>
              <div className="flex items-center gap-2.5 pt-2">
                <Button variant="secondary" size="sm" onClick={() => loadGraph(true)}>
                  <RefreshCw className="h-3.5 w-3.5 mr-1" /> Reload
                </Button>
                <Button variant="primary" size="sm" asChild>
                  <Link href="/assessments?course=dsa-foundations">
                    Start Diagnostic Track
                  </Link>
                </Button>
              </div>
            </div>
          ) : (
            <ReactFlow
              nodes={flowNodes}
              edges={flowEdges}
              nodeTypes={NODE_TYPES}
              nodesDraggable
              onNodeDragStop={handleNodeDrag}
              onInit={setRfInstance}
              onNodeClick={handleNodeClick}
              onPaneClick={() => setSelectedNodeId(null)}
              fitView
              fitViewOptions={{ padding: 0.24 }}
              minZoom={0.4}
              maxZoom={1.6}
              proOptions={{ hideAttribution: true }}
            >
              <Background
                variant={BackgroundVariant.Dots}
                gap={22}
                size={1.2}
                color="rgba(148, 163, 184, 0.18)"
              />
              <Controls className="!bg-surface-elevated !border-border-strong !rounded-lg [&>button]:!bg-surface-elevated [&>button]:!border-border [&>button]:!text-foreground hover:[&>button]:!bg-muted" />
              <MiniMap
                pannable
                zoomable
                className="!bg-surface/90 !border !border-border-strong !rounded-lg"
                maskColor="rgba(13, 20, 32, 0.78)"
                nodeColor={(n) => {
                  const status = (n.data as ConceptFlowNode["data"])?.concept?.status;
                  if (status === "mastered") return "#10B981";
                  if (status === "improving") return "var(--accent-blue)";
                  if (status === "weak") return "#EF4444";
                  return "#64748B";
                }}
              />
            </ReactFlow>
          )}
        </div>

        {/* Glass Side Panel on Node Click */}
        <AnimatePresence>
          {selectedNode ? (
            <motion.aside
              key={selectedNode.id}
              initial={prefersReducedMotion ? false : { opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, x: 12 }}
              transition={prefersReducedMotion ? { duration: 0 } : SNAPPY_SPRING}
              className="lg:col-span-4"
            >
              <Card variant="glass" className="h-auto max-h-[540px] lg:h-[540px] flex flex-col overflow-hidden">
                <CardHeader className="border-b border-border pb-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant={STATUS_BADGE_VARIANT[selectedNode.status]}>
                          {STATUS_LABEL[selectedNode.status]}
                        </Badge>
                        <span className="text-caption text-muted-foreground">
                          {selectedNode.course_title}
                        </span>
                      </div>
                      <CardTitle className="pt-1">{selectedNode.title}</CardTitle>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Close detail panel"
                      onClick={() => setSelectedNodeId(null)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                  {selectedNode.summary ? (
                    <p className="text-caption text-muted-foreground mt-1">
                      {selectedNode.summary}
                    </p>
                  ) : null}
                </CardHeader>

                <CardContent className="flex-1 overflow-y-auto py-4 space-y-5">
                  {/* Mastery Metrics */}
                  <div className="rounded-lg border border-border bg-surface/60 p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-caption text-muted-foreground">
                        Current Mastery
                      </span>
                      <span className="text-h2 font-bold text-foreground tabular-nums">
                        {selectedNode.mastery_score !== null
                          ? `${Math.round(selectedNode.mastery_score)}%`
                          : "Not assessed"}
                      </span>
                    </div>
                    {selectedNode.confidence !== null ? (
                      <p className="mt-1 text-caption text-muted-foreground">
                        Confidence: {Math.round(selectedNode.confidence * 100)}%
                      </p>
                    ) : null}
                  </div>

                  {/* Past Mistakes & Questions Attempted */}
                  <div className="space-y-2.5">
                    <h4 className="text-caption font-semibold text-muted-foreground flex items-center gap-1.5">
                      <ClipboardCheck className="h-3.5 w-3.5" />
                      Past Attempts & Mistakes
                    </h4>
                    {selectedNode.past_attempts.length === 0 ? (
                      <p className="rounded-md border border-border bg-surface/40 p-3 text-caption text-muted-foreground">
                        No quiz attempts recorded for this concept yet.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {selectedNode.past_attempts.map((attempt) => (
                          <div
                            key={attempt.result_id}
                            className="rounded-md border border-border bg-surface/50 p-3 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-caption font-medium text-foreground truncate">
                                {attempt.assessment_title}
                              </span>
                              <span
                                className={cn(
                                  "text-caption font-semibold tabular-nums",
                                  attempt.passed
                                    ? "text-status-success"
                                    : "text-status-danger"
                                )}
                              >
                                {Math.round(attempt.score)}%
                              </span>
                            </div>
                            {attempt.mistakes.length > 0 ? (
                              <div className="space-y-1.5 border-t border-border pt-2">
                                {attempt.mistakes.map((m, i) => (
                                  <div
                                    key={`${attempt.result_id}-${m.question_id}-${i}`}
                                    className="text-caption space-y-0.5"
                                  >
                                    <p className="text-red-300 font-medium">
                                      Missed: {m.prompt}
                                    </p>
                                    {m.student_answer ? (
                                      <p className="text-muted-foreground/90">
                                        Your answer: <span className="text-foreground/85">{m.student_answer}</span>
                                      </p>
                                    ) : null}
                                    <p className="text-muted-foreground">{m.feedback}</p>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-caption text-emerald-300/90 flex items-center gap-1">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                All questions answered accurately.
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Recommended Next Exercises */}
                  <div className="space-y-2.5">
                    <h4 className="text-caption font-semibold text-muted-foreground flex items-center gap-1.5">
                      <BookOpen className="h-3.5 w-3.5" />
                      Recommended Next Exercises
                    </h4>
                    {selectedNode.recommended_exercises.length > 0 ? (
                      <div className="space-y-2">
                        {selectedNode.recommended_exercises.map((ex) => (
                          <Link
                            key={ex.assessment_id}
                            href="/assessments"
                            className="flex items-center justify-between rounded-md border border-border bg-surface/60 px-3 py-2.5 text-caption transition-colors hover:border-accent-violet/60 hover:bg-surface-elevated"
                          >
                            <div>
                              <p className="font-medium text-foreground">{ex.title}</p>
                              <p className="text-muted-foreground capitalize">
                                {ex.assessment_type.replace("_", " ")} • Pass {Math.round(ex.passing_score)}%
                              </p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <p className="rounded-md border border-border bg-surface/40 p-3 text-caption text-muted-foreground">
                        No linked quizzes yet — practice directly with the AI Tutor.
                      </p>
                    )}

                    <Button variant="secondary" size="sm" className="w-full" asChild>
                      <Link
                        href={`/tutor?topic=${encodeURIComponent(selectedNode.title)}`}
                      >
                        <Bot className="h-4 w-4" />
                        Practice {selectedNode.title} with AI Tutor
                      </Link>
                    </Button>
                  </div>

                  <ConceptResources
                    conceptId={selectedNode.id}
                    conceptTitle={selectedNode.title}
                  />
                </CardContent>
              </Card>
            </motion.aside>
          ) : null}
        </AnimatePresence>
      </div>

      {/* AI Recommendation Panel (Gemini) */}
      <Card variant="glass" className="p-5 sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-gradient px-2.5 py-0.5 text-caption font-semibold text-white">
                <Sparkles className="h-3.5 w-3.5" />
                AI Next-Step Recommendation
              </span>
              {recommendation?.concept_title ? (
                <Badge variant={recommendation.status ? STATUS_BADGE_VARIANT[recommendation.status] : "outline"}>
                  Focus: {recommendation.concept_title}
                  {recommendation.mastery_score !== null &&
                  recommendation.mastery_score !== undefined
                    ? ` (${Math.round(recommendation.mastery_score)}%)`
                    : ""}
                </Badge>
              ) : null}
              {recommendation?.prerequisites?.length ? (
                <span className="text-caption text-muted-foreground">
                  Prerequisites: {recommendation.prerequisites.join(", ")}
                </span>
              ) : null}
            </div>

            {recLoading ? (
              <div className="space-y-2 pt-1">
                <Skeleton className="h-4 w-full max-w-xl" />
                <Skeleton className="h-4 w-3/4 max-w-md" />
              </div>
            ) : recError ? (
              <p className="text-body text-status-danger" role="alert">{recError}</p>
            ) : (
              <p className="text-body text-foreground leading-relaxed">
                {recommendation?.recommendation}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => loadRecommendation(selectedCourseId)}
              disabled={recLoading}
            >
              <RefreshCw className={cn("h-4 w-4", recLoading && "animate-spin")} />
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
                  Study Now
                </Link>
              </Button>
            ) : null}
          </div>
        </div>
      </Card>
      </PageContent>
    </main>
  );
}
