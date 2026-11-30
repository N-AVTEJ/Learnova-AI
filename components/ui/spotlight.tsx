import { cn } from "@/lib/utils";

interface SpotlightProps {
  className?: string;
  enabled?: boolean;
}

export function Spotlight({ className, enabled = true }: SpotlightProps) {
  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className={cn("landing-spotlight pointer-events-none absolute inset-0", className)}
    />
  );
}
