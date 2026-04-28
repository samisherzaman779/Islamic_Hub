"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Play, Pause, SkipForward, SkipBack, Headphones, Gauge } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getPlaybackUrls, getAyahAudioUrl, QURAN_RECITERS, type ReciterId } from "@/lib/audio/quran-audio";
import { cn } from "@/lib/utils";

export interface AyahItem {
  surah: number;
  ayah: number;
}

interface QuranAudioPlayerProps {
  ayahs: AyahItem[];
  startIndex?: number;
  onAyahChange?: (index: number, ayah: AyahItem) => void;
  className?: string;
}

export function QuranAudioPlayer({
  ayahs,
  startIndex = 0,
  onAyahChange,
  className,
}: QuranAudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentIndex, setCurrentIndex] = useState(startIndex);
  const [isPlaying, setIsPlaying] = useState(false);
  const [reciter, setReciter] = useState<ReciterId>("Alafasy_128kbps");
  const [playbackRate, setPlaybackRate] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const PLAYBACK_SPEEDS = [0.75, 1, 1.25, 1.5] as const;

  const currentAyah = ayahs[currentIndex];
  const currentUrls = currentAyah
    ? getPlaybackUrls(currentAyah.surah, currentAyah.ayah, reciter)
    : [];

  const playAyahAtIndex = useCallback(
    (index: number) => {
      const ayah = ayahs[index];
      if (!ayah) return;
      const urls = getPlaybackUrls(ayah.surah, ayah.ayah, reciter);
      if (urls.length === 0) return;

      if (!audioRef.current) audioRef.current = new Audio();
      const audio = audioRef.current;
      audio.playbackRate = playbackRate;
      let urlIndex = 0;

      const playNextInSequence = () => {
        if (urlIndex >= urls.length) {
          setIsPlaying(false);
          setLoading(false);
          if (index < ayahs.length - 1) {
            const next = index + 1;
            setCurrentIndex(next);
            onAyahChange?.(next, ayahs[next]!);
            setError(null);
            setLoading(true);
            playAyahAtIndex(next);
          }
          return;
        }
        audio.src = urls[urlIndex]!;
        audio.playbackRate = playbackRate;
        audio.load();
        audio.onended = () => {
          urlIndex++;
          playNextInSequence();
        };
        audio.onerror = () => {
          setError("Failed to load audio");
          setLoading(false);
          setIsPlaying(false);
        };
        audio.play().then(() => {
          setIsPlaying(true);
          setLoading(false);
        }).catch(() => {
          setError("Failed to play audio");
          setLoading(false);
          setIsPlaying(false);
        });
      };

      playNextInSequence();
    },
    [ayahs, onAyahChange, reciter, playbackRate]
  );

  const play = useCallback(() => {
    if (currentUrls.length === 0 || ayahs.length === 0) return;
    setError(null);
    setLoading(true);
    playAyahAtIndex(currentIndex);
  }, [currentUrls.length, ayahs.length, currentIndex, playAyahAtIndex]);

  const pause = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  }, []);

  const playNext = useCallback(() => {
    if (currentIndex < ayahs.length - 1) {
      if (audioRef.current) audioRef.current.pause();
      const next = currentIndex + 1;
      setCurrentIndex(next);
      onAyahChange?.(next, ayahs[next]!);
      setError(null);
      setLoading(true);
      playAyahAtIndex(next);
    } else {
      pause();
    }
  }, [currentIndex, ayahs, onAyahChange, pause, playAyahAtIndex]);

  const playPrev = useCallback(() => {
    if (currentIndex > 0) {
      if (audioRef.current) audioRef.current.pause();
      const prev = currentIndex - 1;
      setCurrentIndex(prev);
      onAyahChange?.(prev, ayahs[prev]!);
      setError(null);
      setLoading(true);
      playAyahAtIndex(prev);
    }
  }, [currentIndex, ayahs, onAyahChange, playAyahAtIndex]);

  // Restart when reciter changes (if playing)
  useEffect(() => {
    if (currentUrls.length === 0 || !isPlaying || !audioRef.current) return;
    playAyahAtIndex(currentIndex);
  }, [reciter, currentUrls.length, isPlaying, currentIndex, playAyahAtIndex]);

  // Update playback speed when changed (if playing)
  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = playbackRate;
  }, [playbackRate]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  if (ayahs.length === 0) return null;

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-2 rounded-lg border bg-muted/30 p-2 sm:p-3",
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          variant="default"
          size="sm"
          onClick={isPlaying ? pause : play}
          disabled={loading}
          className="gap-1.5"
        >
          {isPlaying ? (
            <>
              <Pause className="h-4 w-4" />
              Pause
            </>
          ) : (
            <>
              <Play className="h-4 w-4" />
              Play
            </>
          )}
        </Button>
        {ayahs.length > 1 && (
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={playPrev}
              disabled={currentIndex <= 0}
              aria-label="Previous ayah"
            >
              <SkipBack className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={playNext}
              disabled={currentIndex >= ayahs.length - 1}
              aria-label="Next ayah"
            >
              <SkipForward className="h-4 w-4" />
            </Button>
          </>
        )}
      </div>

      <Select value={reciter} onValueChange={(v) => setReciter(v as ReciterId)}>
        <SelectTrigger className="w-[180px] h-8 sm:h-9 text-xs">
          <Headphones className="h-3.5 w-3.5 mr-1.5 shrink-0" />
          <SelectValue placeholder="Select reciter" />
        </SelectTrigger>
        <SelectContent>
          {QURAN_RECITERS.map((r) => (
            <SelectItem key={r.id} value={r.id}>
              {r.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={String(playbackRate)}
        onValueChange={(v) => setPlaybackRate(parseFloat(v))}
      >
        <SelectTrigger className="h-8 w-[72px] text-xs sm:h-9">
          <Gauge className="mr-1 h-3.5 w-3.5 shrink-0" />
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {PLAYBACK_SPEEDS.map((s) => (
            <SelectItem key={s} value={String(s)}>
              {s}x
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {currentAyah && (
        <span className="text-xs text-muted-foreground">
          {currentAyah.surah}:{currentAyah.ayah}
          {ayahs.length > 1 && ` / ${ayahs.length} ayahs`}
        </span>
      )}

      {error && <span className="text-xs text-destructive">{error}</span>}
    </div>
  );
}
