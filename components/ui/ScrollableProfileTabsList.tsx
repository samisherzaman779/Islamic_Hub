import * as React from "react";
import { cn } from "@/lib/utils";

type Props = {
  children: React.ReactNode;
  className?: string;
};

/**
 * Full-width column for profile tab lists. The tab `TabsList` should use
 * `flex flex-wrap` on small screens (see ahl/entity/sahaba pages) so every
 * option stays visible; avoid a single-row strip that only scrolls on mobile.
 */
export function ScrollableProfileTabsList({ children, className }: Props) {
  return (
    <div
      className={cn(
        "w-full min-w-0",
        "max-sm:-mx-4 max-sm:px-4",
        "sm:mx-0",
        className
      )}
    >
      {children}
    </div>
  );
}
