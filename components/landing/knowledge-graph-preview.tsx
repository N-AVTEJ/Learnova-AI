"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Badge } from "@/components/ui";
import { SNAPPY_SPRING } from "@/lib/motion";

interface GraphNode {
  id: string;
  label: string;
  x: number;
  y: number;
  mastery: number;
  status: "mastered" | "active" | "locked";
  prereq: string;
}

const NODES: GraphNode[] = [
  {
    id: "basics",
    label: "Arrays & Big-O",
    x: 110,
    y: 150,
    mastery: 94,
    status: "mastered",
    prereq: "Root concept",
  },
  {
    id: "recursion",
    label: "Recursion",
    x: 280,
    y: 75,
    mastery: 88,
    status: "mastered",
    prereq: "Arrays & Big-O",
  },
  {
    id: "trees",
    label: "Binary Trees",
    x: 280,
    y: 225,
    mastery: 76,
    status: "active",
    prereq: "Arrays & Big-O",
  },
  {
    id: "graphs",
    label: "Graph Traversal",
    x: 465,
    y: 150,
    mastery: 62,
    status: "active",
    prereq: "Recursion + Binary Trees",
  },
  {
    id: "dp",
    label: "Dynamic Prog.",
    x: 640,
    y: 150,
    mastery: 20,
    status: "locked",
    prereq: "Graph Traversal",
  },
];

const EDGES: [string, string][] = [
  ["basics", "recursion"],
  ["basics", "trees"],
  ["recursion", "graphs"],
  ["trees", "graphs"],
  ["graphs", "dp"],
];

function getNode(id: string): GraphNode {
  return NODES.find((n) => n.id === id) || NODES[0];
}

export function KnowledgeGraphPreview() {
  const prefersReducedMotion = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>("graphs");
  const [simulatedBoosts, setSimulatedBoosts] = useState<Record<string, number>>({});

  useEffect(() => {
    setMounted(true);
  }, []);

  const nodesWithState = NODES.map((n) => {
    const boost = simulatedBoosts[n.id] ?? 0;
    const mastery = Math.min(100, n.mastery + boost);
    const status: GraphNode["status"] =
      mastery >= 85 ? "mastered" : mastery >= 40 ? "active" : "locked";
    return { ...n, mastery, status };
  });

  const activeId = hoveredId ?? selectedId;
  const activeNode = activeId
    ? nodesWithState.find((n) => n.id === activeId) ?? nodesWithState[0]
    : null;
  const hasSimulation = Object.keys(simulatedBoosts).length > 0;

  function handleNodeClick(id: string) {
    setSelectedId(id);
    setSimulatedBoosts((prev) => ({
      ...prev,
      [id]: Math.min(80, (prev[id] ?? 0) + 18),
    }));
  }

  return (
    <div className="glass-panel relative overflow-hidden rounded-xl p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-2.5 w-2.5">
            {mounted && !prefersReducedMotion ? (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
            ) : null}
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
          </span>
          <span className="font-mono text-caption font-medium text-foreground">
            DAG · Knowledge Graph Telemetry
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {hasSimulation ? (
            <button
              type="button"
              onClick={() => setSimulatedBoosts({})}
              className="rounded-md border border-border-strong bg-surface-elevated px-2 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:text-foreground"
            >
              Reset
            </button>
          ) : null}
          <Badge variant="success">Mastered</Badge>
          <Badge variant="accent">Active</Badge>
          <Badge variant="outline">Locked</Badge>
        </div>
      </div>

      <div className="relative w-full overflow-hidden rounded-lg border border-border bg-surface/90">
        <svg
          viewBox="0 0 760 300"
          className="h-auto w-full"
          role="img"
          aria-label="Interactive knowledge graph preview"
        >
          <defs>
            <linearGradient id="edgeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#C5EE70" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#77CDB5" stopOpacity="0.9" />
            </linearGradient>
            <filter id="nodeGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Subtle architectural grid */}
          <pattern id="kg-grid" width="38" height="38" patternUnits="userSpaceOnUse">
            <path
              d="M 38 0 L 0 0 0 38"
              fill="none"
              stroke="rgba(255,255,255,0.035)"
              strokeWidth="1"
            />
          </pattern>
          <rect width="760" height="300" fill="url(#kg-grid)" />

          {/* Edges draw in once after nodes settle + live signal pulses */}
          {EDGES.map(([fromId, toId], idx) => {
            const from = getNode(fromId);
            const to = getNode(toId);
            const pathD = `M ${from.x} ${from.y} L ${to.x} ${to.y}`;
            const isConnected =
              hoveredId === null || hoveredId === fromId || hoveredId === toId;

            return (
              <g
                key={`${fromId}-${toId}`}
                style={{ opacity: isConnected ? 1 : 0.28, transition: "opacity 180ms ease" }}
              >
                <line
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke="rgba(255,255,255,0.09)"
                  strokeWidth="2"
                />
                {mounted ? (
                  <>
                    <motion.path
                      d={pathD}
                      fill="none"
                      stroke="url(#edgeGradient)"
                      strokeWidth="2.25"
                      strokeLinecap="round"
                      initial={
                        prefersReducedMotion
                          ? { pathLength: 1, opacity: 0.9 }
                          : { pathLength: 0, opacity: 0 }
                      }
                      animate={{ pathLength: 1, opacity: 0.9 }}
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : {
                              pathLength: {
                                duration: 0.42,
                                ease: "easeOut",
                                delay: 0.52 + idx * 0.08,
                              },
                              opacity: {
                                duration: 0.2,
                                delay: 0.52 + idx * 0.08,
                              },
                            }
                      }
                    />
                    {!prefersReducedMotion ? (
                      <motion.circle
                        r="3"
                        fill="#D5F48B"
                        initial={{ cx: from.x, cy: from.y, opacity: 0 }}
                        animate={{
                          cx: [from.x, to.x],
                          cy: [from.y, to.y],
                          opacity: [0, 0.95, 0.95, 0],
                        }}
                        transition={{
                          duration: 2.2,
                          repeat: Infinity,
                          repeatDelay: 1.4,
                          delay: 1.1 + idx * 0.35,
                          ease: "easeInOut",
                        }}
                      />
                    ) : null}
                  </>
                ) : null}
              </g>
            );
          })}

          {/* Nodes stagger in once on mount */}
          {nodesWithState.map((node, idx) => {
            const strokeColor =
              node.status === "mastered"
                ? "#10B981"
                : node.status === "active"
                ? "#77CDB5"
                : "rgba(255,255,255,0.25)";
            const isHovered = hoveredId === node.id;
            const isSelected = selectedId === node.id;
            const isDimmed = hoveredId !== null && hoveredId !== node.id;

            return (
              <motion.g
                key={node.id}
                style={{ transformOrigin: `${node.x}px ${node.y}px` }}
                className="cursor-pointer outline-none"
                tabIndex={0}
                role="button"
                aria-label={`${node.label}: ${node.mastery}% mastery, ${node.status}. Click to simulate mastery`}
                onClick={() => handleNodeClick(node.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleNodeClick(node.id);
                  }
                }}
                onMouseEnter={() => setHoveredId(node.id)}
                onMouseLeave={() => setHoveredId(null)}
                onFocus={() => setHoveredId(node.id)}
                onBlur={() => setHoveredId(null)}
                initial={
                  mounted && !prefersReducedMotion
                    ? { opacity: 0, scale: 0.86 }
                    : false
                }
                animate={{
                  opacity: isDimmed ? 0.5 : 1,
                  scale: isHovered && !prefersReducedMotion ? 1.07 : 1,
                }}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : isHovered
                    ? SNAPPY_SPRING
                    : {
                        duration: 0.34,
                        delay: idx * 0.08,
                        ease: [0.22, 1, 0.36, 1],
                      }
                }
              >
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={34}
                  fill="#0D1222"
                  stroke={strokeColor}
                  strokeWidth={isHovered || isSelected ? "3" : "2.5"}
                  filter={node.status !== "locked" ? "url(#nodeGlow)" : undefined}
                />
                <text
                  x={node.x}
                  y={node.y - 2}
                  textAnchor="middle"
                  fill="#F1F5F9"
                  fontSize="11.5"
                  fontWeight="600"
                  fontFamily="var(--font-mono), monospace"
                >
                  {node.mastery}%
                </text>
                <text
                  x={node.x}
                  y={node.y + 13}
                  textAnchor="middle"
                  fill="#94A3B8"
                  fontSize="9"
                >
                  {node.status === "mastered"
                    ? "Mastered"
                    : node.status === "active"
                    ? "Active"
                    : "Locked"}
                </text>
                <rect
                  x={node.x - 54}
                  y={node.y + 42}
                  width="108"
                  height="22"
                  rx="6"
                  fill="#141B31"
                  stroke={isHovered ? "rgba(167,139,250,0.45)" : "rgba(255,255,255,0.1)"}
                />
                <text
                  x={node.x}
                  y={node.y + 56}
                  textAnchor="middle"
                  fill="#F1F5F9"
                  fontSize="10.5"
                  fontWeight="500"
                >
                  {node.label}
                </text>
              </motion.g>
            );
          })}
        </svg>

        {/* Precision Telemetry Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-background/60 px-4 py-2.5 text-caption">
          <AnimatePresence mode="wait">
            {activeNode ? (
              <motion.div
                key={activeNode.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
                className="flex flex-wrap items-center gap-3 font-mono text-[11px]"
              >
                <span className="text-foreground font-semibold">{activeNode.label}</span>
                <span className="text-muted-foreground">·</span>
                <span className="text-purple-300">{activeNode.mastery}% mastery</span>
                <span className="text-muted-foreground">·</span>
                <span className="text-muted-foreground">Prereq: {activeNode.prereq}</span>
              </motion.div>
            ) : (
              <motion.span
                key="default-hint"
                initial={prefersReducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                transition={{ duration: 0.16 }}
                className="font-mono text-[11px] text-muted-foreground"
              >
                Hover or focus any concept node to inspect prerequisite dependencies
              </motion.span>
            )}
          </AnimatePresence>
          <span className="font-mono text-[11px] text-muted-foreground">
            5 nodes · 5 edges
          </span>
        </div>
      </div>
    </div>
  );
}
