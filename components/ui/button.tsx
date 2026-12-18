"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { motion, type HTMLMotionProps } from "framer-motion";
import { DURATION_FAST, GENTLE_EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "relative inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-[0.9375rem] leading-[1.6] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 select-none",
  {
    variants: {
      variant: {
        primary:
          "bg-brand-gradient text-white hover:bg-brand-gradient-hover shadow-[0_6px_18px_rgba(29,78,216,0.28)] border border-transparent",
        accent:
          "bg-white text-accent-primary border border-accent-primary/25 hover:bg-surface-elevated font-semibold shadow-sm",
        secondary:
          "bg-white/85 text-foreground border border-border-strong backdrop-blur-md hover:bg-surface-elevated hover:border-accent-primary/35",
        ghost:
          "text-muted-foreground hover:text-foreground hover:bg-accent-primary/[0.07]",
        danger:
          "bg-status-danger/10 text-status-danger border border-status-danger/30 hover:bg-status-danger/20",
      },
      size: {
        sm: "h-8 px-3 text-[0.8125rem]",
        md: "h-9 px-4 text-[0.8125rem] sm:text-[0.9375rem]",
        lg: "h-11 px-5 text-[0.9375rem]",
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
    if (asChild) {
      return (
        <motion.span
          tabIndex={-1}
          whileTap={disabled ? undefined : { scale: 0.98 }}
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
        whileTap={disabled ? undefined : { scale: 0.98 }}
        transition={{ duration: DURATION_FAST, ease: GENTLE_EASE }}
        className={cn(buttonVariants({ variant, size, className }))}
        {...(props as HTMLMotionProps<"button">)}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
