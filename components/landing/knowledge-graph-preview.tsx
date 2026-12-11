"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui";
import { DRAW_EASE, DURATION_FAST, GENTLE_EASE, SNAPPY_SPRING } from "@/lib/motion";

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

interface KnowledgeGraphPreviewProps {
  onNodePulse?: () => void;
}

interface NodeShockwave {
  id: number;
  x: number;
  y: number;
  color: string;
}

export function KnowledgeGraphPreview({ onNodePulse }: KnowledgeGraphPreviewProps = {}) {
  const prefersReducedMotion = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>("graphs");
  const [simulatedBoosts, setSimulatedBoosts] = useState<Record<string, number>>({});
  const [shockwaves, setShockwaves] = useState<NodeShockwave[]>([]);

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
    const clickedNode = getNode(id);
    const waveId = Date.now() + Math.random();
    setShockwaves((prev) => [
      ...prev.slice(-3),
      { id: waveId, x: clickedNode.x, y: clickedNode.y, color: "#2EC492" },
    ]);
    window.setTimeout(() => {
      setShockwaves((prev) => prev.filter((w) => w.id !== waveId));
    }, 750);
    onNodePulse?.();
  }

  return (
    <div className="instrument-panel relative overflow-hidden rounded-xl p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-accent-primary" />
          <span className="font-mono text-caption font-medium text-foreground">
            prerequisite_graph.svg
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <AnimatePresence>
            {hasSimulation ? (
              <motion.button
                key="reset-btn"
                type="button"
                initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.92 }}
                transition={{ duration: DURATION_FAST }}
                onClick={() => setSimulatedBoosts({})}
                className="inline-flex items-center gap-1 rounded-md border border-border-strong bg-surface-elevated px-2 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:text-foreground"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </motion.button>
            ) : null}
          </AnimatePresence>
          <Badge variant="success">Mastered</Badge>
          <Badge variant="accent" className="border-accent-secondary/30 bg-accent-secondary/10 text-accent-secondary">
            Active
          </Badge>
          <Badge variant="outline">Locked</Badge>
        </div>
      </div>

      <div className="relative w-full overflow-hidden rounded-lg border border-border bg-background/90">
        <svg
          viewBox="0 0 760 300"
          className="h-auto w-full"
          role="img"
          aria-label="Interactive prerequisite knowledge graph preview"
        >
          <defs>
            <pattern id="kg-grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path
                d="M 32 0 L 0 0 0 32"
                fill="none"
                stroke="rgba(236,239,244,0.035)"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="760" height="300" fill="url(#kg-grid)" />

          {/* Prerequisite edges */}
          {EDGES.map(([fromId, toId], idx) => {
            const from = getNode(fromId);
            const to = getNode(toId);
            const pathD = `M ${from.x} ${from.y} L ${to.x} ${to.y}`;
            const isConnected =
              hoveredId === null || hoveredId === fromId || hoveredId === toId;
            const fromNode = nodesWithState.find((n) => n.id === fromId);
            const edgeColor =
              fromNode?.status === "mastered"
                ? "var(--accent-primary)"
                : "var(--accent-secondary)";

            return (
              <g
                key={`${fromId}-${toId}`}
                style={{ opacity: isConnected ? 1 : 0.22, transition: "opacity 160ms ease" }}
              >
                <line
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke="rgba(236,239,244,0.07)"
                  strokeWidth="1.5"
                />
                {mounted ? (
                  <motion.path
                    d={pathD}
                    fill="none"
                    stroke={edgeColor}
                    strokeOpacity={0.75}
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    initial={
                      prefersReducedMotion
                        ? { pathLength: 1, opacity: 0.75 }
                        : { pathLength: 0, opacity: 0 }
                    }
                    animate={{ pathLength: 1, opacity: 0.75 }}
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : {
                            pathLength: {
                              duration: 0.45,
                              ease: DRAW_EASE,
                              delay: 0.3 + idx * 0.07,
                            },
                            opacity: {
                              duration: 0.2,
                              delay: 0.3 + idx * 0.07,
                            },
                          }
                    }
                  />
                ) : null}
              </g>
            );
          })}

          {/* Concept nodes */}
          {nodesWithState.map((node, idx) => {
            const ringColor =
              node.status === "mastered"
                ? "#2EC492"
                : node.status === "active"
                ? "#5B9CF6"
                : "rgba(236,239,244,0.22)";
            const isHovered = hoveredId === node.id;
            const isSelected = selectedId === node.id;
            const isDimmed = hoveredId !== null && hoveredId !== node.id;

            const ringRadius = 33;
            const ringCirc = 2 * Math.PI * ringRadius;
            const ringOffset = ringCirc - (node.mastery / 100) * ringCirc;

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
                initial={{ opacity: 0, scale: 0.88 }}
                animate={{
                  opacity: isDimmed ? 0.45 : 1,
                  scale: isHovered && !prefersReducedMotion ? 1.05 : 1,
                }}
                whileTap={{ scale: 0.96 }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : isHovered
                    ? SNAPPY_SPRING
                    : {
                        duration: 0.3,
                        delay: idx * 0.06,
                        ease: GENTLE_EASE,
                      }
                }
              >
                {/* Selection ring */}
                {isSelected ? (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={39}
                    fill="none"
                    stroke="rgba(236,239,244,0.18)"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                ) : null}

                {/* Node base */}
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={33}
                  fill="#12151A"
                  stroke="rgba(236,239,244,0.1)"
                  strokeWidth="1.5"
                />

                {/* Animated mastery arc */}
                {mounted ? (
                  <motion.circle
                    cx={node.x}
                    cy={node.y}
                    r={ringRadius}
                    fill="none"
                    stroke={ringColor}
                    strokeWidth={isHovered || isSelected ? "2.75" : "2.25"}
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    initial={
                      prefersReducedMotion
                        ? { strokeDashoffset: ringOffset }
                        : { strokeDashoffset: ringCirc }
                    }
                    animate={{ strokeDashoffset: ringOffset }}
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { duration: 0.55, delay: 0.15 + idx * 0.06, ease: GENTLE_EASE }
                    }
                    transform={`rotate(-90 ${node.x} ${node.y})`}
                  />
                ) : (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={ringRadius}
                    fill="none"
                    stroke={ringColor}
                    strokeWidth={isHovered || isSelected ? "2.75" : "2.25"}
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={ringOffset}
                    transform={`rotate(-90 ${node.x} ${node.y})`}
                  />
                )}

                <text
                  x={node.x}
                  y={node.y - 2}
                  textAnchor="middle"
                  fill="#ECEFF4"
                  fontSize="12"
                  fontWeight="600"
                  fontFamily="var(--font-geist-mono), monospace"
                >
                  {node.mastery}%
                </text>
                <text
                  x={node.x}
                  y={node.y + 13}
                  textAnchor="middle"
                  fill="#8F98A6"
                  fontSize="9"
                  fontFamily="var(--font-geist-sans), sans-serif"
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
                  rx="5"
                  fill="#181C23"
                  stroke={isHovered || isSelected ? "rgba(236,239,244,0.28)" : "rgba(236,239,244,0.1)"}
                />
                <text
                  x={node.x}
                  y={node.y + 56}
                  textAnchor="middle"
                  fill="#ECEFF4"
                  fontSize="10.5"
                  fontWeight="500"
                  fontFamily="var(--font-geist-sans), sans-serif"
                >
                  {node.label}
                </text>
              </motion.g>
            );
          })}

          {/* Expanding click shockwave rings */}
          {shockwaves.map((wave) => (
            <motion.circle
              key={wave.id}
              cx={wave.x}
              cy={wave.y}
              r={34}
              fill="none"
              stroke={wave.color}
              strokeWidth="2.5"
              initial={{ r: 34, opacity: 0.9 }}
              animate={{ r: 88, opacity: 0 }}
              transition={{ duration: 0.68, ease: DRAW_EASE }}
              pointerEvents="none"
            />
          ))}
        </svg>

        {/* Concept telemetry bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface/80 px-4 py-2.5 text-caption">
          <AnimatePresence mode="wait">
            {activeNode ? (
              <motion.div
                key={`${activeNode.id}-${activeNode.mastery}`}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.14 }}
                className="flex flex-wrap items-center gap-2.5 text-caption"
              >
                <span className="font-medium text-foreground">{activeNode.label}</span>
                <span className="text-border-strong">/</span>
                <span className="font-mono text-accent-primary tabular-nums">
                  {activeNode.mastery}% mastery
                </span>
                <span className="text-border-strong">/</span>
                <span className="text-muted-foreground">
                  Requires: {activeNode.prereq}
                </span>
              </motion.div>
            ) : null}
          </AnimatePresence>
          <span className="font-mono text-[11px] text-muted-foreground">
            Click node to simulate +18%
          </span>
        </div>
      </div>
    </div>
  );
}
