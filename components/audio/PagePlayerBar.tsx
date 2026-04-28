"use client";

import { Play, Pause, SkipBack, SkipForward } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReciterSelector } from "@/components/audio/ReciterSelector";
import { usePagePlaybackContext } from "@/contexts/PagePlaybackContext";
import { cn } from "@/lib/utils";

interface PagePlayerBarProps {
  className?: string;
  currentPage?: number;
}

export function PagePlayerBar({ className, currentPage }: PagePlayerBarProps) {
  const playback = usePagePlaybackContext();
  if (!playback) return null;

  const {
    currentIndex,
    isPlaying,
    isFullPageMode,
    isFullQuranMode,
    totalAyahs,
    playPage,
    playFullQuran,
    resume,
    playNextAyah,
    playPrevAyah,
    pause,
    canGoPrev,
    canGoNext,
  } = playback;

  if (totalAyahs === 0) return null;

  const showPlay = !isFullPageMode || !isPlaying;

  return (
    <div
      className={cn(
        "sticky top-0 z-10 mb-4 flex flex-wrap items-center gap-1.5 rounded-xl border border-primary/15 bg-background/95 px-2 py-2.5 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-background/85 sm:mb-6 sm:gap-3 sm:px-4 sm:py-3.5 dark:border-primary/20 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.04)]",
        className
      )}
    >
      <div className="flex items-center gap-1.5 sm:gap-2">
        <Button
          variant="default"
          size="sm"
          onClick={() => {
            if (!showPlay) pause();
            else if ((isFullPageMode || isFullQuranMode) && !isPlaying) resume();
            else playFullQuran(0);
          }}
          aria-label={showPlay ? "Play Full Quran" : "Pause"}
          className="h-9 px-2.5 sm:h-9 sm:px-3 text-xs sm:text-sm"
        >
          {showPlay ? (
            <>
              <Play className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span className="sm:hidden">Play</span>
              <span className="hidden sm:inline">Play Full Quran</span>
            </>
          ) : (
            <>
              <Pause className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              Pause
            </>
          )}
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="h-9 w-9"
          onClick={playPrevAyah}
          disabled={!canGoPrev}
          aria-label="Previous ayah"
        >
          <SkipBack className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="h-9 w-9"
          onClick={playNextAyah}
          disabled={!canGoNext}
          aria-label="Next ayah"
        >
          <SkipForward className="h-4 w-4" />
        </Button>
      </div>
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
        <ReciterSelector size="sm" />
        {(isFullPageMode || isFullQuranMode) && (
          <span className="text-[10px] sm:text-xs text-muted-foreground truncate">
            {isFullQuranMode && currentPage != null
              ? `Page ${currentPage} · ${currentIndex + 1}/${totalAyahs}`
              : `Ayah ${currentIndex + 1}/${totalAyahs}`}
          </span>
        )}
      </div>
    </div>
  );
}
