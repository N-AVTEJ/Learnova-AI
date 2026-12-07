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
  "relative overflow-hidden border transition-[border-color,background-color] duration-150",
  {
    variants: {
      variant: {
        default: "rounded-xl bg-surface border-border",
        glass: "glass-panel rounded-xl",
        elevated: "rounded-lg bg-surface-elevated border-border-strong",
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
  ({ className, variant, interactive = false, spotlight = false, children, onMouseMove, ...props }, ref) => {
    const prefersReducedMotion = useReducedMotion();
    const [mounted, setMounted] = React.useState(false);
    React.useEffect(() => setMounted(true), []);
    const reduced = mounted && Boolean(prefersReducedMotion);
    const enableLift = interactive && !reduced;
    const enableSpotlight = spotlight && !reduced;
    const mouseX = useMotionValue(-200);
    const mouseY = useMotionValue(-200);

    const spotlightBg = useMotionTemplate`radial-gradient(280px circle at ${mouseX}px ${mouseY}px, rgba(46, 196, 146, 0.08), transparent 75%)`;

    function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
      if (enableSpotlight) {
        const rect = e.currentTarget.getBoundingClientRect();
        mouseX.set(e.clientX - rect.left);
        mouseY.set(e.clientY - rect.top);
      }
      onMouseMove?.(e);
    }

    return (
      <motion.div
        ref={ref}
        whileHover={enableLift ? { y: -2 } : undefined}
        whileTap={enableLift ? { scale: 0.995 } : undefined}
        transition={TACTILE_SPRING}
        onMouseMove={enableSpotlight || onMouseMove ? handleMouseMove : undefined}
        className={cn(
          cardVariants({ variant }),
          "group",
          interactive && "hover:border-border-strong hover:bg-surface-elevated/80",
          className
        )}
        {...(props as HTMLMotionProps<"div">)}
      >
        {enableSpotlight ? (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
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
    className={cn("relative z-10 flex flex-col gap-1.5 p-5 sm:p-6", className)}
    {...props}
  />
));
CardHeader.displayName = "CardHeader";

const CardTitle = React.forwardRef<
  HTMLHeadingElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <h3 ref={ref} className={cn("text-h3 font-medium text-foreground", className)} {...props} />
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
    className={cn("relative z-10 px-5 pb-5 sm:px-6 sm:pb-6", className)}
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
    className={cn("relative z-10 flex items-center px-5 pb-5 pt-2 sm:px-6 sm:pb-6", className)}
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
