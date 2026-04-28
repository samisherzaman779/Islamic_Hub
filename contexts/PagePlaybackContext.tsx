"use client";

import { useEffect } from "react";
import {
  createContext,
  useContext,
  type ReactNode,
} from "react";
import { usePagePlayback, type UsePagePlaybackOptions } from "@/hooks/usePagePlayback";
import { registerPlaybackActions, unregisterPlaybackActions } from "@/lib/audio/global-playback-store";

type PagePlayback = ReturnType<typeof usePagePlayback>;

const PagePlaybackContext = createContext<PagePlayback | null>(null);

export function PagePlaybackProvider({
  children,
  ...options
}: UsePagePlaybackOptions & { children: ReactNode }) {
  const playback = usePagePlayback(options);

  useEffect(() => {
    const a = {
      pause: playback.pause,
      resume: playback.resume,
      prev: playback.playPrevAyah,
      next: playback.playNextAyah,
      canPrev: playback.canGoPrev,
      canNext: playback.canGoNext,
      currentIndex: playback.currentIndex,
      totalAyahs: playback.totalAyahs,
      currentPage: options.page,
      isFullQuranMode: playback.isFullQuranMode,
    };
    registerPlaybackActions(a);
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
    playback.isFullQuranMode,
    options.page,
  ]);

  return (
    <PagePlaybackContext.Provider value={playback}>
      {children}
    </PagePlaybackContext.Provider>
  );
}

export function usePagePlaybackContext() {
  return useContext(PagePlaybackContext);
}
