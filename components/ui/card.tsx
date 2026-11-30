"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  type HTMLMotionProps,
} from "framer-motion";
import { TACTILE_SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils";

const cardVariants = cva(
  "relative overflow-hidden rounded-lg transition-colors duration-200",
  {
    variants: {
      variant: {
        default:
          "bg-surface border border-border shadow-surface shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]",
        glass: "glass-panel",
        elevated:
          "bg-surface-elevated border border-border-strong shadow-surface shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface CardProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof cardVariants> {
  interactive?: boolean;
  spotlight?: boolean;
}

const Card = React.forwardRef<HTMLDivElement, CardProps>(
  (
    {
      className,
      variant,
      interactive = false,
      spotlight = true,
      onMouseMove,
      children,
      ...props
    },
    ref
  ) => {
    const [mounted, setMounted] = React.useState(false);
    React.useEffect(() => {
      setMounted(true);
    }, []);

    const prefersReducedMotion = useReducedMotion();
    const mouseX = useMotionValue(-999);
    const mouseY = useMotionValue(-999);

    const spotlightBg = useMotionTemplate`radial-gradient(280px circle at ${mouseX}px ${mouseY}px, rgba(197, 238, 112, 0.1), rgba(119, 205, 181, 0.055) 45%, transparent 80%)`;

    const enableSpotlight = mounted && spotlight && !prefersReducedMotion;
    const enableLift = mounted && interactive && !prefersReducedMotion;

    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
      if (enableSpotlight) {
        const rect = e.currentTarget.getBoundingClientRect();
        mouseX.set(e.clientX - rect.left);
        mouseY.set(e.clientY - rect.top);
      }
      onMouseMove?.(e);
    };

    const handleMouseLeave = () => {
      if (enableSpotlight) {
        mouseX.set(-999);
        mouseY.set(-999);
      }
    };

    return (
      <motion.div
        ref={ref}
        whileHover={enableLift ? { y: -2 } : undefined}
        transition={TACTILE_SPRING}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className={cn(
          cardVariants({ variant }),
          "group",
          interactive &&
            "hover:border-border-strong hover:shadow-[0_16px_40px_rgba(0,0,0,0.28),inset_0_1px_0_rgba(255,255,255,0.08)]",
          className
        )}
        {...(props as HTMLMotionProps<"div">)}
      >
        {enableSpotlight ? (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            style={{ background: spotlightBg }}
          />
        ) : null}
        {children}
      </motion.div>
    );
  }
);
Card.displayName = "Card";

const CardHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("relative z-10 flex flex-col gap-2 p-6", className)}
    {...props}
  />
));
CardHeader.displayName = "CardHeader";

const CardTitle = React.forwardRef<
  HTMLHeadingElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <h3 ref={ref} className={cn("text-h3 text-foreground", className)} {...props} />
));
CardTitle.displayName = "CardTitle";

const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn("text-body text-muted-foreground", className)}
    {...props}
  />
));
CardDescription.displayName = "CardDescription";

const CardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("relative z-10 px-6 pb-6", className)}
    {...props}
  />
));
CardContent.displayName = "CardContent";

const CardFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("relative z-10 flex items-center px-6 pb-6 pt-2", className)}
    {...props}
  />
));
CardFooter.displayName = "CardFooter";

export {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  cardVariants,
};
