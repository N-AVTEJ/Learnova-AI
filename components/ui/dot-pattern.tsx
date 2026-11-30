"use client";

import { useId, type SVGProps } from "react";

import { cn } from "@/lib/utils";

interface DotPatternProps extends Omit<SVGProps<SVGSVGElement>, "width" | "height"> {
  width?: number;
  height?: number;
  dotRadius?: number;
  className?: string;
}

export function DotPattern({
  width = 22,
  height = 22,
  dotRadius = 0.8,
  className,
  ...props
}: DotPatternProps) {
  const patternId = useId().replace(/:/g, "");

  return (
    <svg
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 h-full w-full text-accent-blue/15", className)}
      {...props}
    >
      <defs>
        <pattern id={patternId} width={width} height={height} patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r={dotRadius} fill="currentColor" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  );
}
