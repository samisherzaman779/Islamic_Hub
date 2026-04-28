"use client";

import { useEffect, useState } from "react";
import { Play, Pause, SkipBack, SkipForward } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  subscribe,
  getAudioState,
  isPaused,
  pauseOnly,
  resume as resumeAudio,
} from "@/lib/audio/audio-manager";
import {
  subscribePlaybackActions,
  getPlaybackActions,
} from "@/lib/audio/global-playback-store";
import { QURAN_SURAHS } from "@/lib/data/surah-names";
import { cn } from "@/lib/utils";

export function NowPlayingBar() {
  const [audioState, setAudioState] = useState(getAudioState());
  const [actions, setActions] = useState(getPlaybackActions());

  useEffect(() => {
    return subscribe(setAudioState);
  }, []);

  useEffect(() => {
    return subscribePlaybackActions(setActions);
  }, []);

  const hasActiveAudio =
    audioState.currentSurah &&
    audioState.currentAyah &&
    (audioState.isPlaying || isPaused());

  useEffect(() => {
    if (hasActiveAudio) {
      document.body.classList.add("now-playing-visible");
    } else {
      document.body.classList.remove("now-playing-visible");
    }
    return () => document.body.classList.remove("now-playing-visible");
  }, [hasActiveAudio]);

  if (!hasActiveAudio) return null;

  const surahInfo = QURAN_SURAHS.find((s) => s.number === audioState.currentSurah);
  const showPlay = !audioState.isPlaying;
  const progress =
    actions && actions.totalAyahs > 0
      ? ((actions.currentIndex + 1) / actions.totalAyahs) * 100
      : 0;

  const handlePlayPause = () => {
    if (showPlay) {
      actions ? actions.resume() : resumeAudio();
    } else {
      actions ? actions.pause() : pauseOnly();
    }
  };

  return (
    <div
      className={cn(
        "fixed bottom-0 left-0 right-0 z-50",
        "border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80",
        "shadow-[0_-4px_12px_rgba(0,0,0,0.08)] dark:shadow-[0_-4px_12px_rgba(0,0,0,0.3)]",
        "pb-[env(safe-area-inset-bottom)]"
      )}
    >
      {/* Progress bar */}
      {actions && actions.totalAyahs > 0 && (
        <div className="h-0.5 w-full bg-muted/50">
          <div
            className="h-full bg-primary transition-all duration-200"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      <div className="mx-auto flex max-w-4xl items-center gap-2 px-3 py-2.5 sm:gap-4 sm:px-6 sm:py-3">
        {/* Surah + Ayah info */}
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium sm:text-sm">
            {surahInfo ? (
              <>
                <span dir="rtl" lang="ar" className="font-arabic">
                  {surahInfo.arabic}
                </span>
                <span className="mx-2 text-muted-foreground">·</span>
                <span>{surahInfo.transliteration}</span>
              </>
            ) : (
              `Surah ${audioState.currentSurah}`
            )}
          </p>
          <p className="text-[10px] text-muted-foreground sm:text-xs">
            {actions
              ? actions.isFullQuranMode && actions.currentPage != null
                ? `Page ${actions.currentPage} · Ayah ${actions.currentIndex + 1} / ${actions.totalAyahs}`
                : `Ayah ${actions.currentIndex + 1} / ${actions.totalAyahs}`
              : `Ayah ${audioState.currentAyah}`}
          </p>
        </div>

        {/* Media controls */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 sm:h-10 sm:w-10"
            onClick={() => actions?.prev()}
            disabled={!actions?.canPrev}
            aria-label="Previous ayah"
          >
            <SkipBack className="h-4 w-4 sm:h-5 sm:w-5" />
          </Button>
          <Button
            variant="default"
            size="sm"
            onClick={handlePlayPause}
            className="inline-flex h-9 min-w-9 shrink-0 items-center justify-center gap-2 px-3 sm:h-10 sm:min-w-[7rem] sm:px-4"
            aria-label={showPlay ? "Resume" : "Pause"}
          >
            {showPlay ? (
              <Play className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />
            ) : (
              <Pause className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />
            )}
            <span className="hidden text-sm font-medium sm:inline">
              {showPlay ? "Resume" : "Pause"}
            </span>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 sm:h-10 sm:w-10"
            onClick={() => actions?.next()}
            disabled={!actions?.canNext}
            aria-label="Next ayah"
          >
            <SkipForward className="h-4 w-4 sm:h-5 sm:w-5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
