import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "bg-surface-elevated text-foreground border border-border",
        accent:
          "bg-accent-primary/10 text-accent-primary border border-accent-primary/25",
        success:
          "bg-sky-500/12 text-sky-700 border border-sky-500/25",
        warning:
          "bg-amber-500/12 text-amber-800 border border-amber-500/25",
        outline: "border border-border-strong text-muted-foreground bg-white/60",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
