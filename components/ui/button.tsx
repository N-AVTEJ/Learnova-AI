"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { motion, useReducedMotion, type HTMLMotionProps } from "framer-motion";
import { DURATION_FAST, GENTLE_EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "relative inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-body font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 select-none",
  {
    variants: {
      variant: {
        primary:
          "bg-foreground text-background hover:bg-foreground/90 border border-transparent",
        accent:
          "bg-accent-primary text-[#071510] hover:bg-accent-primary/90 border border-transparent font-semibold",
        secondary:
          "bg-surface-elevated text-foreground border border-border-strong hover:bg-white/[0.06] hover:border-white/20",
        ghost:
          "text-muted-foreground hover:text-foreground hover:bg-white/[0.05]",
        danger:
          "bg-status-danger/15 text-status-danger border border-status-danger/30 hover:bg-status-danger/25",
      },
      size: {
        sm: "h-8 px-3 text-caption",
        md: "h-9 px-4 text-caption sm:text-body",
        lg: "h-11 px-5 text-body",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size, asChild = false, disabled, ...props }, ref) => {
    const prefersReducedMotion = useReducedMotion();

    if (asChild) {
      return (
        <motion.span
          whileTap={prefersReducedMotion || disabled ? undefined : { scale: 0.98 }}
          transition={{ duration: DURATION_FAST, ease: GENTLE_EASE }}
          className="inline-flex"
        >
          <Slot
            ref={ref}
            className={cn(buttonVariants({ variant, size, className }))}
            {...props}
          />
        </motion.span>
      );
    }

    return (
      <motion.button
        ref={ref}
        disabled={disabled}
        whileTap={prefersReducedMotion || disabled ? undefined : { scale: 0.98 }}
        transition={{ duration: DURATION_FAST, ease: GENTLE_EASE }}
        className={cn(buttonVariants({ variant, size, className }))}
        {...(props as HTMLMotionProps<"button">)}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
