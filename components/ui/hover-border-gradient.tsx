import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

// Adapted from Aceternity UI's Hover Border Gradient by Manu Arora.
// The border responds to focus and hover without a continuous animation.
export function HoverBorderGradient({
  children, className, ...props
}: ComponentProps<"button">) {
  return (
    <button type="button" {...props} className={cn("hover-border-gradient", className)}>
      <span className="hover-border-gradient-edge" aria-hidden="true" />
      <span className="hover-border-gradient-content">{children}</span>
    </button>
  );
}
