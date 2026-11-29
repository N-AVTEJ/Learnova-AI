"use client";

import { motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  CircleDashed,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { MasteryStatus } from "./types";

export const STATUS_STYLE: Record<
  MasteryStatus,
  {
    label: string;
    container: string;
    bar: string;
    pill: string;
    iconColor: string;
  }
> = {
  mastered: {
    label: "Mastered",
    container:
      "border-status-success/65 bg-status-success/[0.11] shadow-[0_0_26px_-6px_rgba(16,185,129,0.5)]",
    bar: "bg-status-success",
    pill: "bg-status-success/20 text-emerald-300 border-status-success/40",
    iconColor: "text-status-success",
  },
  improving: {
    label: "Improving",
    container:
      "border-accent-blue/65 bg-accent-blue/[0.11] shadow-[0_0_24px_-6px_rgba(59,130,246,0.48)]",
    bar: "bg-accent-blue",
    pill: "bg-accent-blue/20 text-blue-300 border-accent-blue/40",
    iconColor: "text-accent-blue",
  },
  weak: {
    label: "Weak",
    container:
      "border-status-danger/65 bg-status-danger/[0.11] shadow-[0_0_24px_-6px_rgba(239,68,68,0.45)]",
    bar: "bg-status-danger",
    pill: "bg-status-danger/20 text-red-300 border-status-danger/40",
    iconColor: "text-status-danger",
  },
  not_assessed: {
    label: "Not assessed",
    container: "border-border-strong bg-surface/90 shadow-surface",
    bar: "bg-muted-foreground/40",
    pill: "bg-muted/80 text-muted-foreground border-border-strong",
    iconColor: "text-muted-foreground",
  },
};

export function StatusIcon({
  status,
  className,
}: {
  status: MasteryStatus;
  className?: string;
}) {
  switch (status) {
    case "mastered":
      return <CheckCircle2 className={cn("h-4 w-4", className)} />;
    case "improving":
      return <TrendingUp className={cn("h-4 w-4", className)} />;
    case "weak":
      return <AlertTriangle className={cn("h-4 w-4", className)} />;
    default:
      return <CircleDashed className={cn("h-4 w-4", className)} />;
  }
}

interface MasteryTransitionCardProps {
  title: string;
  subtitle?: string;
  fromStatus: MasteryStatus;
  toStatus: MasteryStatus;
  newScore: number;
  className?: string;
}

export function MasteryTransitionCard({
  title,
  subtitle,
  fromStatus,
  toStatus,
  newScore,
  className,
}: MasteryTransitionCardProps) {
  const style = STATUS_STYLE[toStatus];
  const fromStyle = STATUS_STYLE[fromStatus];
  const scorePct = Math.round(newScore);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: [1.06, 1] }}
      transition={{ duration: 0.65, ease: "easeOut" }}
      className={cn(
        "relative rounded-lg border p-4 backdrop-blur-md ring-2 ring-accent-violet shadow-glow",
        style.container,
        className
      )}
    >
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.12, duration: 0.3 }}
        className="inline-flex items-center gap-1.5 rounded-full border border-accent-violet/50 bg-surface-elevated px-2.5 py-0.5 text-[11px] font-semibold text-purple-200 shadow-glow"
      >
        {fromStyle.label} → {style.label}
      </motion.div>

      <div className="mt-3 flex items-start justify-between gap-3">
        <div>
          {subtitle ? (
            <p className="text-[11px] font-medium text-muted-foreground">
              {subtitle}
            </p>
          ) : null}
          <h4 className="text-h3 font-semibold text-foreground">{title}</h4>
        </div>
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium shrink-0",
            style.pill
          )}
        >
          <StatusIcon status={toStatus} className={cn("h-3 w-3", style.iconColor)} />
          {style.label}
        </span>
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between text-caption">
          <span className="text-muted-foreground">Mastery Score</span>
          <span className="font-semibold text-foreground tabular-nums">
            {scorePct}%
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-background/70">
          <motion.div
            className={cn("h-full rounded-full", style.bar)}
            initial={{ width: "10%" }}
            animate={{ width: `${scorePct}%` }}
            transition={{ duration: 0.75, ease: "easeOut" }}
          />
        </div>
      </div>
    </motion.div>
  );
}
