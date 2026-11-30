import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, error, ...props }, ref) => {
    return (
      <div className="w-full space-y-2">
        <input
          type={type}
          ref={ref}
          className={cn(
            "flex h-10 w-full rounded-md border bg-surface px-4 py-2 text-body text-foreground placeholder:text-muted-foreground/70 transition-[border-color,box-shadow] duration-200 ease-out",
            "focus-visible:outline-none focus-visible:border-accent-violet/70 focus-visible:ring-2 focus-visible:ring-accent-violet/40 focus-visible:shadow-[0_0_18px_-5px_rgba(156,141,240,0.42),0_0_12px_-5px_rgba(110,174,216,0.32)]",
            "disabled:cursor-not-allowed disabled:opacity-50",
            error ? "border-status-danger/60" : "border-border-strong",
            className
          )}
          {...props}
        />
        {error ? (
          <p className="text-caption text-status-danger">{error}</p>
        ) : null}
      </div>
    );
  }
);
Input.displayName = "Input";

export { Input };
