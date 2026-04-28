"use client";

import { Play, Pause, SkipBack, SkipForward } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReciterSelector } from "@/components/audio/ReciterSelector";
import { useSurahPlaybackContext } from "@/contexts/SurahPlaybackContext";
import { cn } from "@/lib/utils";

interface SurahPlayerBarProps {
  className?: string;
}

export function SurahPlayerBar({ className }: SurahPlayerBarProps) {
  const playback = useSurahPlaybackContext();
  if (!playback) return null;

  const {
    currentIndex,
    isPlaying,
    isFullSurahMode,
    totalAyahs,
    playSurah,
    resume,
    playNextAyah,
    playPrevAyah,
    pause,
    canGoPrev,
    canGoNext,
  } = playback;

  if (totalAyahs === 0) return null;

  const showPlay = !isFullSurahMode || !isPlaying;
  const showPause = isFullSurahMode && isPlaying;

  return (
    <div
      className={cn(
        "sticky top-0 z-10 -mx-2 -mt-2 mb-3 flex flex-wrap items-center gap-1.5 rounded-xl border border-primary/15 bg-background/95 px-2 py-2 shadow-sm backdrop-blur sm:gap-3 sm:-mx-6 sm:-mt-4 sm:mb-5 sm:px-5 sm:py-3 lg:-mx-8 lg:-mt-6 lg:mb-6 lg:px-8 lg:py-3.5 dark:border-primary/20 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.04)] supports-[backdrop-filter]:bg-background/85",
        className
      )}
    >
      <div className="flex items-center gap-1.5 sm:gap-2">
        <Button
          variant="default"
          size="sm"
          onClick={() => {
            if (showPause) pause();
            else if (isFullSurahMode && !isPlaying) resume();
            else playSurah(0);
          }}
          aria-label={showPlay ? "Play Full Surah" : "Pause"}
          className="h-9 px-2.5 sm:px-3 text-xs sm:text-sm"
        >
          {showPlay ? (
            <>
              <Play className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span className="sm:hidden">Play</span>
              <span className="hidden sm:inline">Play Full Surah</span>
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
        {isFullSurahMode && (
          <span className="text-[10px] sm:text-xs text-muted-foreground truncate">
            Ayah {currentIndex + 1}/{totalAyahs}
          </span>
        )}
      </div>
    </div>
  );
}
