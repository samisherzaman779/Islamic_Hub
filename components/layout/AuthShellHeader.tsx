"use client";

import Link from "next/link";
import { BookOpen } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

/**
 * Minimal header for /login and /register: brand (home) + theme only, no main nav.
 */
export function AuthShellHeader() {
  return (
    <header className="sticky top-0 z-40 w-full shrink-0 border-b border-border/40 bg-background/80 backdrop-blur-md dark:border-white/5">
      <div className="mx-auto flex h-14 w-full max-w-2xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
        <Link
          href="/"
          className="group flex min-w-0 max-w-[min(100%,14rem)] items-center gap-2.5 transition-opacity hover:opacity-90 sm:max-w-[16rem] sm:gap-3"
        >
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary dark:bg-primary/15 sm:h-10 sm:w-10"
            aria-hidden
          >
            <BookOpen className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={1.75} />
          </span>
          <span className="truncate font-serif text-base font-semibold leading-tight tracking-wide sm:text-lg">
            <span className="text-primary">Quran</span>
            <span className="text-muted-foreground"> & </span>
            <span className="text-primary">Hadith</span>
          </span>
        </Link>
        <ThemeToggle className="h-9 w-9 shrink-0 text-muted-foreground hover:bg-muted hover:text-foreground" />
      </div>
    </header>
  );
}
