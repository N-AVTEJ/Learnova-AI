import type { HTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/utils";

interface ShimmerButtonProps extends HTMLAttributes<HTMLSpanElement> {
  children: ReactNode;
  disabled?: boolean;
}

export function ShimmerButton({
  children,
  className,
  disabled = false,
  ...props
}: ShimmerButtonProps) {
  return (
    <span
      className={cn(
        "shimmer-cta group/cta relative isolate inline-flex rounded-md",
        disabled && "pointer-events-none",
        className,
      )}
      {...props}
    >
      <span aria-hidden="true" className="shimmer-cta-surface">
        <span className="shimmer-cta-sweep" />
      </span>
      {children}
    </span>
  );
}
