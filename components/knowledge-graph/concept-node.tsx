"use client";

import { memo, useState } from "react";
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ProgressRing } from "@/components/ui";
import { cn } from "@/lib/utils";
import { STATUS_STYLE, StatusIcon } from "./mastery-transition";
import type { KnowledgeGraphNodeData, MasteryStatus } from "./types";

export interface ConceptFlowNodeData extends Record<string, unknown> {
  concept: KnowledgeGraphNodeData;
  isSelected: boolean;
  isHighlighted: boolean;
  isDimmed: boolean;
  transitionFrom?: MasteryStatus | null;
}

export type ConceptFlowNode = Node<ConceptFlowNodeData, "concept">;

function ConceptNodeComponent({ data, dragging }: NodeProps<ConceptFlowNode>) {
  const { concept, isSelected, isHighlighted, isDimmed, transitionFrom } = data;
  const style = STATUS_STYLE[concept.status];
  const scorePct = concept.mastery_score !== null ? Math.round(concept.mastery_score) : 0;
  const hasTransition = Boolean(transitionFrom && transitionFrom !== concept.status);
  const [hovered, setHovered] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      layoutId={isSelected ? undefined : `kg-node-${concept.id}`}
      layout="position"
      initial={hasTransition ? { scale: 0.92 } : { opacity: 0, scale: 0.96 }}
      animate={{
        opacity: isDimmed ? 0.22 : 1,
        scale: dragging
          ? 1.04
          : hasTransition
          ? [1.08, 1]
          : isSelected
          ? 1.03
          : 1,
      }}
      transition={
        prefersReducedMotion
          ? { duration: 0 }
          : hasTransition
          ? { duration: 0.65, ease: "easeOut" }
          : { type: "spring", stiffness: 340, damping: 24 }
      }
      whileHover={prefersReducedMotion ? undefined : { scale: isDimmed ? 1 : 1.02 }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      className={cn(
        "relative w-[248px] rounded-lg border p-3.5 backdrop-blur-md transition-colors duration-300 cursor-grab active:cursor-grabbing select-none",
        style.container,
        hasTransition && "ring-2 ring-accent-violet shadow-glow",
        isSelected && "ring-2 ring-accent-violet shadow-glow",
        isHighlighted && !isSelected && "ring-2 ring-accent-blue/80 shadow-glow"
      )}
    >
      {/* Hover mini mastery preview tooltip */}
      <AnimatePresence>
        {hovered && !dragging && !isSelected ? (
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.96 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            role="tooltip"
            className="pointer-events-none absolute -top-[72px] left-1/2 z-30 flex -translate-x-1/2 items-center gap-2.5 rounded-lg glass-panel px-3 py-2 shadow-glass whitespace-nowrap"
          >
            <ProgressRing
              value={concept.mastery_score !== null ? scorePct : 0}
              size={38}
              strokeWidth={3.5}
              className="[&_span]:text-[10px]"
            />
            <div className="text-left">
              <p className="text-caption font-semibold text-foreground tabular-nums">
                {concept.mastery_score !== null ? `${scorePct}% mastery` : "Not assessed"}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {concept.past_attempts.length}{" "}
                {concept.past_attempts.length === 1 ? "attempt" : "attempts"} · Click to inspect
              </p>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <Handle
        type="target"
        position={Position.Left}
        className="!h-2.5 !w-2.5 !border-2 !border-background !bg-border-strong"
      />

      {hasTransition && transitionFrom ? (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute -top-3 right-3 rounded-full border border-accent-violet/50 bg-surface-elevated px-2 py-0.5 text-[10px] font-semibold text-purple-200 shadow-glow"
        >
          {STATUS_STYLE[transitionFrom].label} → {style.label}
        </motion.div>
      ) : null}

      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-medium text-muted-foreground truncate">
          {concept.course_title}
        </span>
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium shrink-0",
            style.pill
          )}
        >
          <StatusIcon status={concept.status} className={cn("h-3 w-3", style.iconColor)} />
          {style.label}
        </span>
      </div>

      <h3 className="mt-1.5 text-sm font-semibold text-foreground leading-snug line-clamp-2">
        {concept.title}
      </h3>

      <div className="mt-3">
        <div className="flex items-center justify-between text-[11px] mb-1">
          <span className="text-muted-foreground">Mastery</span>
          <span className="font-semibold text-foreground tabular-nums">
            {concept.mastery_score !== null ? `${scorePct}%` : "—"}
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-background/70">
          <motion.div
            className={cn("h-full rounded-full", style.bar)}
            initial={{ width: hasTransition ? "10%" : `${scorePct}%` }}
            animate={{ width: `${concept.mastery_score !== null ? scorePct : 0}%` }}
            transition={{ duration: 0.75, ease: "easeOut" }}
          />
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border-2 !border-background !bg-border-strong"
      />
    </motion.div>
  );
}

export const ConceptNode = memo(ConceptNodeComponent);
