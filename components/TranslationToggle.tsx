"use client";

import { useTranslationLanguage } from "@/contexts/TranslationContext";
import { cn } from "@/lib/utils";

export function TranslationToggle({
  className,
  fullWidth,
  compact,
}: {
  className?: string;
  /** Equal-width segments — useful in drawers / mobile sheets */
  fullWidth?: boolean;
  /** Smaller padding/text — mobile navbar */
  compact?: boolean;
}) {
  const { language, setLanguage } = useTranslationLanguage();

  const segment = cn(
    "min-w-0 rounded-full font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
    compact ? "px-1.5 text-[10px] sm:px-2 sm:text-xs" : "px-2.5 text-xs"
  );

  const active =
    "bg-primary font-semibold text-primary-foreground shadow-sm ring-1 ring-primary/40 dark:ring-primary/50";

  const inactive =
    "text-muted-foreground hover:bg-muted/80 hover:text-foreground dark:hover:bg-white/10";

  return (
    <div
      role="group"
      aria-label="Translation language"
      className={cn(
        "inline-flex gap-0.5 rounded-full border border-border/70 bg-muted/40 p-0.5 dark:border-white/10 dark:bg-black/20",
        fullWidth && "flex w-full",
        className
      )}
    >
      <button
        type="button"
        onClick={() => setLanguage("urdu")}
        className={cn(
          segment,
          fullWidth ? "min-h-11 flex-1 py-2.5" : "py-1.5",
          language === "urdu" ? active : inactive
        )}
        aria-pressed={language === "urdu"}
      >
        اردو
      </button>
      <button
        type="button"
        onClick={() => setLanguage("english")}
        className={cn(
          segment,
          fullWidth ? "min-h-11 flex-1 py-2.5" : "py-1.5",
          language === "english" ? active : inactive
        )}
        aria-pressed={language === "english"}
      >
        English
      </button>
    </div>
  );
}
