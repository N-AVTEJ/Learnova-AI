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
  "relative overflow-hidden border transition-[border-color,background-color,box-shadow] duration-200",
  {
    variants: {
      variant: {
        default: "rounded-xl bg-surface border-border shadow-surface",
        glass: "glass-panel rounded-2xl",
        elevated: "rounded-lg bg-surface-elevated border-border-strong shadow-surface",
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
      spotlight = false,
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

    const spotlightBg = useMotionTemplate`radial-gradient(280px circle at ${mouseX}px ${mouseY}px, rgba(156, 141, 240, 0.12), rgba(110, 174, 216, 0.07) 45%, transparent 80%)`;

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
            "hover:border-accent-violet/35 hover:shadow-[0_18px_38px_rgba(2,8,20,0.28),0_0_26px_-18px_rgba(156,141,240,0.42)]",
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
