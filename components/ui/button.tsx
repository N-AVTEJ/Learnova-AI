"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  type HTMLMotionProps,
} from "framer-motion";
import { cn } from "@/lib/utils";
import { ShimmerButton } from "./shimmer-button";

const buttonVariants = cva(
  "relative overflow-hidden inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-body font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-violet/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 select-none",
  {
    variants: {
      variant: {
        primary:
          "bg-brand-gradient text-white shadow-glow shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] hover:bg-brand-gradient-hover",
        secondary:
          "bg-surface-elevated text-foreground border border-border-strong shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:bg-white/[0.08] hover:border-white/25",
        ghost:
          "text-muted-foreground hover:text-foreground hover:bg-white/[0.06]",
        danger:
          "bg-status-danger/15 text-status-danger border border-status-danger/30 hover:bg-status-danger/25",
      },
      size: {
        sm: "h-8 px-3 text-caption",
        md: "h-10 px-4",
        lg: "h-12 px-6 text-base",
        icon: "h-10 w-10",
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

const MAX_MAGNET_PX = 6;

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size,
      asChild = false,
      disabled,
      onMouseMove,
      onMouseLeave,
      ...props
    },
    ref
  ) => {
    const [mounted, setMounted] = React.useState(false);
    React.useEffect(() => {
      setMounted(true);
    }, []);

    const prefersReducedMotion = useReducedMotion();
    const isMagnetic =
      mounted &&
      (variant === "primary" || variant === undefined) &&
      !disabled &&
      !prefersReducedMotion;

    const rawX = useMotionValue(0);
    const rawY = useMotionValue(0);
    const springX = useSpring(rawX, { stiffness: 320, damping: 22, mass: 0.5 });
    const springY = useSpring(rawY, { stiffness: 320, damping: 22, mass: 0.5 });

    const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
      if (isMagnetic) {
        const rect = e.currentTarget.getBoundingClientRect();
        const relX = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
        const relY = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
        rawX.set(Math.max(-MAX_MAGNET_PX, Math.min(MAX_MAGNET_PX, relX * MAX_MAGNET_PX)));
        rawY.set(Math.max(-MAX_MAGNET_PX, Math.min(MAX_MAGNET_PX, relY * MAX_MAGNET_PX)));
      }
      onMouseMove?.(e as React.MouseEvent<HTMLButtonElement>);
    };

    const handleMouseLeave = (e: React.MouseEvent<HTMLElement>) => {
      if (isMagnetic) {
        rawX.set(0);
        rawY.set(0);
      }
      onMouseLeave?.(e as React.MouseEvent<HTMLButtonElement>);
    };

    if (asChild) {
      const child = (
        <Slot
          ref={ref}
          className={cn(buttonVariants({ variant, size, className }))}
          {...props}
        />
      );

      return (
        <motion.span
          style={isMagnetic ? { x: springX, y: springY } : undefined}
          whileTap={mounted && !prefersReducedMotion ? { scale: 0.97 } : undefined}
          transition={{ duration: 0.14, ease: "easeOut" }}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className="inline-flex"
        >
          {variant === "primary" ? (
            <ShimmerButton disabled={disabled}>{child}</ShimmerButton>
          ) : (
            child
          )}
        </motion.span>
      );
    }

    const button = (
      <motion.button
        ref={ref}
        disabled={disabled}
        style={isMagnetic ? { x: springX, y: springY } : undefined}
        whileHover={mounted && !prefersReducedMotion ? { y: -1 } : undefined}
        whileTap={mounted && !prefersReducedMotion ? { scale: 0.97 } : undefined}
        transition={{ duration: 0.15, ease: "easeOut" }}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className={cn(buttonVariants({ variant, size, className }))}
        {...(props as HTMLMotionProps<"button">)}
      />
    );

    return variant === "primary" ? (
      <ShimmerButton disabled={disabled}>{button}</ShimmerButton>
    ) : (
      button
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
