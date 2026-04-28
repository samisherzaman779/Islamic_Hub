"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { stop, pauseOnly, resume as resumeAudio, subscribe } from "@/lib/audio/audio-manager";
import { useReciter } from "@/contexts/ReciterContext";

export interface SurahPlaybackState {
  currentIndex: number;
  isPlaying: boolean;
  isFullSurahMode: boolean;
}

export interface UseSurahPlaybackOptions {
  surahId: number;
  totalAyahs: number;
}

export function useSurahPlayback({
  surahId,
  totalAyahs,
}: UseSurahPlaybackOptions) {
  const { reciter } = useReciter();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFullSurahMode, setIsFullSurahMode] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const onAyahEndRef = useRef<(() => void) | null>(null);

  // Sync isPlaying from audio-manager
  useEffect(() => {
    return subscribe((s) => {
      setIsPlaying(s.isPlaying);
    });
  }, []);

  const handleAyahEnd = useCallback(() => {
    if (!isFullSurahMode) return;
    if (currentIndex >= totalAyahs - 1) {
      setIsFullSurahMode(false);
      stop();
      return;
    }
    setCurrentIndex((prev) => prev + 1);
  }, [isFullSurahMode, currentIndex, totalAyahs]);

  // Store handler for AyahInlinePlayer to call
  onAyahEndRef.current = handleAyahEnd;

  const playSurah = useCallback(
    (startIndex = 0) => {
      if (totalAyahs === 0) return;
      const idx = Math.max(0, Math.min(startIndex, totalAyahs - 1));
      setCurrentIndex(idx);
      setIsFullSurahMode(true);
      // Actual playback is triggered by AyahInlinePlayer when isActiveFromSurahPlayer becomes true
    },
    [totalAyahs]
  );

  const playNextAyah = useCallback(() => {
    stop();
    if (currentIndex >= totalAyahs - 1) {
      setIsFullSurahMode(false);
      return;
    }
    setCurrentIndex((prev) => prev + 1);
    setIsFullSurahMode(true);
  }, [currentIndex, totalAyahs]);

  const playPrevAyah = useCallback(() => {
    stop();
    if (currentIndex <= 0) return;
    setCurrentIndex((prev) => prev - 1);
    setIsFullSurahMode(true);
  }, [currentIndex]);

  const pause = useCallback(() => {
    pauseOnly();
    // Keep isFullSurahMode true - user can resume from same position
  }, []);

  const resume = useCallback(() => {
    resumeAudio();
    setIsFullSurahMode(true);
  }, []);

  const stopPlayback = useCallback(() => {
    stop();
    setIsFullSurahMode(false);
  }, []);

  // Scroll to active ayah when currentIndex changes
  useEffect(() => {
    if (!isFullSurahMode) return;
    const el = document.getElementById(`ayah-card-${currentIndex}`);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [currentIndex, isFullSurahMode]);

  // Restart current ayah when reciter changes (if playing)
  useEffect(() => {
    if (isPlaying && isFullSurahMode) {
      stop();
      setCurrentIndex((prev) => prev);
      // Force re-trigger: briefly clear then set
      setIsFullSurahMode(false);
      setTimeout(() => {
        setIsFullSurahMode(true);
      }, 0);
    }
  }, [reciter]); // eslint-disable-line react-hooks/exhaustive-deps

  return {
    currentIndex,
    isPlaying,
    isFullSurahMode,
    totalAyahs,
    reciter,
    playSurah,
    playNextAyah,
    playPrevAyah,
    pause,
    resume,
    stop: stopPlayback,
    onAyahEnd: () => onAyahEndRef.current?.(),
    canGoPrev: currentIndex > 0,
    canGoNext: currentIndex < totalAyahs - 1,
  };
}
