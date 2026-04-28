"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();

  const isDark = resolvedTheme === "dark";

  function handleClick() {
    setTheme(isDark ? "light" : "dark");
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleClick();
    }
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={cn(
        "transition-all duration-300 ease-in-out",
        "hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-primary/50",
        "dark:hover:bg-primary/20 dark:hover:shadow-[0_0_12px_rgba(147,197,253,0.15)]",
        className
      )}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "روشن موڈ" : "تاریک موڈ"}
    >
      <span className="relative inline-flex h-5 w-5">
        <Sun
          className={cn(
            "h-5 w-5 transition-all duration-300",
            isDark ? "rotate-90 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100"
          )}
          aria-hidden
        />
        <Moon
          className={cn(
            "absolute inset-0 h-5 w-5 transition-all duration-300",
            isDark ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-0 opacity-0"
          )}
          aria-hidden
        />
      </span>
    </Button>
  );
}
