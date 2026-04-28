"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { stop, pauseOnly, resume as resumeAudio, subscribe } from "@/lib/audio/audio-manager";
import { useReciter } from "@/contexts/ReciterContext";

export interface UsePagePlaybackOptions {
  page: number;
  totalAyahs: number;
  onPageComplete?: () => void;
  isAdvancingRef?: React.MutableRefObject<boolean>;
}

export function usePagePlayback({
  page,
  totalAyahs,
  onPageComplete,
  isAdvancingRef,
}: UsePagePlaybackOptions) {
  const { reciter } = useReciter();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFullPageMode, setIsFullPageMode] = useState(false);
  const [isFullQuranMode, setIsFullQuranMode] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const onAyahEndRef = useRef<(() => void) | null>(null);

  // When page/ayahs change: reset OR continue (if advancing for full Quran)
  useEffect(() => {
    if (isAdvancingRef?.current) {
      isAdvancingRef.current = false;
      setCurrentIndex(0);
      setIsFullPageMode(true);
      return;
    }
    stop();
    setCurrentIndex(0);
    setIsFullPageMode(false);
    setIsFullQuranMode(false);
  }, [page, totalAyahs]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync isPlaying from audio-manager
  useEffect(() => {
    return subscribe((s) => {
      setIsPlaying(s.isPlaying);
    });
  }, []);

  const handleAyahEnd = useCallback(() => {
    if (!isFullPageMode) return;
    if (currentIndex >= totalAyahs - 1) {
      if (isFullQuranMode && onPageComplete) {
        onPageComplete();
        return;
      }
      setIsFullPageMode(false);
      setIsFullQuranMode(false);
      stop();
      return;
    }
    setCurrentIndex((prev) => prev + 1);
  }, [isFullPageMode, isFullQuranMode, currentIndex, totalAyahs, onPageComplete]);

  onAyahEndRef.current = handleAyahEnd;

  const playPage = useCallback(
    (startIndex = 0) => {
      if (totalAyahs === 0) return;
      const idx = Math.max(0, Math.min(startIndex, totalAyahs - 1));
      setCurrentIndex(idx);
      setIsFullPageMode(true);
      setIsFullQuranMode(false);
    },
    [totalAyahs]
  );

  const playFullQuran = useCallback(
    (startIndex = 0) => {
      if (totalAyahs === 0) return;
      const idx = Math.max(0, Math.min(startIndex, totalAyahs - 1));
      setCurrentIndex(idx);
      setIsFullPageMode(true);
      setIsFullQuranMode(true);
    },
    [totalAyahs]
  );

  const playNextAyah = useCallback(() => {
    stop();
    if (currentIndex >= totalAyahs - 1) {
      setIsFullPageMode(false);
      return;
    }
    setCurrentIndex((prev) => prev + 1);
    setIsFullPageMode(true);
  }, [currentIndex, totalAyahs]);

  const playPrevAyah = useCallback(() => {
    stop();
    if (currentIndex <= 0) return;
    setCurrentIndex((prev) => prev - 1);
    setIsFullPageMode(true);
  }, [currentIndex]);

  const pause = useCallback(() => {
    pauseOnly();
    // Keep isFullPageMode/isFullQuranMode true - user can resume from same position
  }, []);

  const resume = useCallback(() => {
    resumeAudio();
    // Modes already true from pause - no need to set
  }, []);

  const stopPlayback = useCallback(() => {
    stop();
    setIsFullPageMode(false);
    setIsFullQuranMode(false);
  }, []);

  // Scroll to active ayah when currentIndex changes
  useEffect(() => {
    if (!isFullPageMode) return;
    const el = document.getElementById(`ayah-page-${currentIndex}`);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [currentIndex, isFullPageMode]);

  // Restart current ayah when reciter changes (if playing)
  useEffect(() => {
    if (isPlaying && isFullPageMode) {
      stop();
      setCurrentIndex((prev) => prev);
      setIsFullPageMode(false);
      setTimeout(() => setIsFullPageMode(true), 0);
    }
  }, [reciter]); // eslint-disable-line react-hooks/exhaustive-deps

  return {
    currentIndex,
    isPlaying,
    isFullPageMode: isFullPageMode,
    isFullQuranMode: isFullQuranMode,
    totalAyahs,
    reciter,
    playPage,
    playFullQuran,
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
