"use client";

import { cn } from "@/lib/utils";

const phaseLabels: Record<string, { label: string; labelUrdu: string }> = {
  qiyam: { label: "Qiyam (standing)", labelUrdu: "قیام" },
  takbir_move: { label: "Takbir (movement)", labelUrdu: "تکبیر" },
  ruku: { label: "Ruku (bowing)", labelUrdu: "رکوع" },
  itidal: { label: "Itidal (standing)", labelUrdu: "اعتدال" },
  sajdah: { label: "Sajdah (prostration)", labelUrdu: "سجدہ" },
  jalsa: { label: "Jalsa (sitting)", labelUrdu: "جلسہ" },
  tashahhud: { label: "Tashahhud (sitting)", labelUrdu: "تشہد" },
  salam: { label: "Salam", labelUrdu: "سلام" },
};

export function getPhaseLabel(phase: string) {
  return phaseLabels[phase] ?? { label: phase, labelUrdu: phase };
}

export function PostureIcon({
  phase,
  className,
}: {
  phase: string;
  className?: string;
}) {
  const base = "flex items-center justify-center rounded-lg p-2";
  const iconSize = "h-5 w-5";

  switch (phase) {
    case "qiyam":
      return (
        <div
          className={cn(base, "bg-primary/15 text-primary", className)}
          title="Standing"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className={iconSize}
          >
            <path d="M12 2v20M8 6l4-4 4 4M8 18l4 4 4-4" />
          </svg>
        </div>
      );
    case "ruku":
      return (
        <div
          className={cn(base, "bg-amber-500/15 text-amber-600 dark:text-amber-400", className)}
          title="Bowing"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className={iconSize}
          >
            <path d="M4 12h16M12 4v16" />
            <path d="M8 8l4 4 4-4" strokeLinecap="round" />
          </svg>
        </div>
      );
    case "itidal":
      return (
        <div
          className={cn(base, "bg-primary/15 text-primary", className)}
          title="Standing after ruku"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className={iconSize}
          >
            <path d="M12 2v20M8 6l4-4 4 4" />
          </svg>
        </div>
      );
    case "sajdah":
      return (
        <div
          className={cn(base, "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400", className)}
          title="Prostration"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className={iconSize}
          >
            <path d="M4 14h16M12 6v12M8 10l4 4 4-4" strokeLinecap="round" />
          </svg>
        </div>
      );
    case "jalsa":
    case "tashahhud":
      return (
        <div
          className={cn(base, "bg-blue-500/15 text-blue-600 dark:text-blue-400", className)}
          title="Sitting"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className={iconSize}
          >
            <path d="M4 18h16M8 14v4M16 14v4M6 10l6 6 6-6" strokeLinecap="round" />
          </svg>
        </div>
      );
    case "salam":
      return (
        <div
          className={cn(base, "bg-primary/15 text-primary", className)}
          title="Salam"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className={iconSize}
          >
            <path d="M7 12h10M12 7l-3 3 3 3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      );
    case "takbir_move":
      return (
        <div
          className={cn(base, "bg-muted text-muted-foreground", className)}
          title="Allahu Akbar (when changing position)"
        >
          <span className="text-xs font-arabic">الله أكبر</span>
        </div>
      );
    default:
      return (
        <div className={cn(base, "bg-muted", className)}>
          <span className="text-xs">{phase}</span>
        </div>
      );
  }
}
