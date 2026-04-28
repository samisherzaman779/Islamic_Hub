"use client";

import { useEffect } from "react";
import {
  createContext,
  useContext,
  type ReactNode,
} from "react";
import { useSurahPlayback, type UseSurahPlaybackOptions } from "@/hooks/useSurahPlayback";
import { registerPlaybackActions, unregisterPlaybackActions } from "@/lib/audio/global-playback-store";

type SurahPlayback = ReturnType<typeof useSurahPlayback>;

const SurahPlaybackContext = createContext<SurahPlayback | null>(null);

export function SurahPlaybackProvider({
  children,
  ...options
}: UseSurahPlaybackOptions & { children: ReactNode }) {
  const playback = useSurahPlayback(options);

  useEffect(() => {
    registerPlaybackActions({
      pause: playback.pause,
      resume: playback.resume,
      prev: playback.playPrevAyah,
      next: playback.playNextAyah,
      canPrev: playback.canGoPrev,
      canNext: playback.canGoNext,
      currentIndex: playback.currentIndex,
      totalAyahs: playback.totalAyahs,
    });
    return () => unregisterPlaybackActions();
  }, [
    playback.pause,
    playback.resume,
    playback.playPrevAyah,
    playback.playNextAyah,
    playback.canGoPrev,
    playback.canGoNext,
    playback.currentIndex,
    playback.totalAyahs,
  ]);

  return (
    <SurahPlaybackContext.Provider value={playback}>
      {children}
    </SurahPlaybackContext.Provider>
  );
}

export function useSurahPlaybackContext() {
  return useContext(SurahPlaybackContext);
}
