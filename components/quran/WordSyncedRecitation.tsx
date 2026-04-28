"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Play, Pause, SkipForward, SkipBack, Headphones } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getPlaybackUrls, getAyahAudioUrl, QURAN_RECITERS, type ReciterId } from "@/lib/audio/quran-audio";
import { splitBismillahFromAyah } from "@/lib/quran/bismillah";
import {
  findWordAtTime,
  type WordWithTiming,
} from "@/lib/audio/quran-segments";
import { loadBismillahTiming, loadAyahTiming } from "@/lib/audio/quran-timing";
import { playWordAudio } from "@/lib/audio/word-pronunciation";
import { cn } from "@/lib/utils";

export interface AyahWithText {
  surah: number;
  ayah: number;
  arabic: string;
}

interface WordSyncedRecitationProps {
  ayahs: AyahWithText[];
  startIndex?: number;
  onAyahChange?: (index: number, ayah: AyahWithText) => void;
  /** Called when last ayah of surah ends - for auto transition to next surah */
  onLastAyahEnd?: (surahNumber: number) => void;
  /** Auto-play on mount (e.g. when navigating from previous surah) */
  autoPlay?: boolean;
  className?: string;
}

export function WordSyncedRecitation({
  ayahs,
  startIndex = 0,
  onAyahChange,
  onLastAyahEnd,
  autoPlay = false,
  className,
}: WordSyncedRecitationProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const wordRefs = useRef<Map<number, HTMLSpanElement>>(new Map());

  const [currentIndex, setCurrentIndex] = useState(startIndex);
  const [isPlaying, setIsPlaying] = useState(false);
  const [reciter, setReciter] = useState<ReciterId>("Alafasy_128kbps");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [highlightedWordIndex, setHighlightedWordIndex] = useState(-1);
  const [words, setWords] = useState<WordWithTiming[]>([]);
  const [isBismillahWords, setIsBismillahWords] = useState(false);
  const [duration, setDuration] = useState(0);
  const wordsRef = useRef<WordWithTiming[]>([]);
  const timeUpdateHandlerRef = useRef<(() => void) | null>(null);

  const currentAyah = ayahs[currentIndex];

  useEffect(() => {
    wordsRef.current = words;
  }, [words]);

  const playAtIndex = useCallback(
    (index: number) => {
      const ayah = ayahs[index];
      if (!ayah || ayahs.length === 0) return;
      setCurrentIndex(index);
      setError(null);
      setLoading(true);
      setHighlightedWordIndex(-1);

      const urls = getPlaybackUrls(ayah.surah, ayah.ayah, reciter);
      const { ayahOnly } = splitBismillahFromAyah(ayah.surah, ayah.ayah, ayah.arabic);
      const textForTiming = ayahOnly || ayah.arabic;

      if (!audioRef.current) audioRef.current = new Audio();
      const audio = audioRef.current;
      let urlIndex = 0;

      const playNextInSequence = () => {
        if (urlIndex >= urls.length) {
          setIsPlaying(false);
          setHighlightedWordIndex(-1);
          if (index < ayahs.length - 1) {
            const next = index + 1;
            setCurrentIndex(next);
            onAyahChange?.(next, ayahs[next]!);
            setWords([]);
            setError(null);
            setLoading(true);
            playAtIndex(next);
          } else if (ayah.surah < 114) {
            onLastAyahEnd?.(ayah.surah);
          }
          return;
        }

        audio.src = urls[urlIndex]!;
        audio.load();
        setWords([]);
        setHighlightedWordIndex(-1);

        const onLoadedMetadata = async () => {
          const d = audio.duration;
          setDuration(d);
          if (urlIndex === 0 && urls.length > 1) {
            const w = await loadBismillahTiming(d);
            setWords(w);
            setIsBismillahWords(true);
          } else {
            const w = await loadAyahTiming(
              ayah.surah,
              ayah.ayah,
              textForTiming,
              d
            );
            setWords(w);
            setIsBismillahWords(false);
          }
        };

        const onTimeUpdate = () => {
          if (wordsRef.current.length === 0) return;
          const t = audio.currentTime;
          const w = wordsRef.current;
          const idx = findWordAtTime(w, t);
          setHighlightedWordIndex(idx);
        };
        timeUpdateHandlerRef.current = onTimeUpdate;

        const onCanPlay = () => {
          setLoading(false);
          audio.play().then(() => setIsPlaying(true)).catch(() => {
            setError("Failed to play");
            setLoading(false);
          });
        };

        const onEnded = () => {
          urlIndex++;
          playNextInSequence();
        };

        audio.addEventListener("loadedmetadata", onLoadedMetadata, { once: true });
        audio.addEventListener("canplay", onCanPlay, { once: true });
        audio.addEventListener("timeupdate", onTimeUpdate);
        audio.addEventListener("ended", onEnded, { once: true });
        audio.load();
      };

      playNextInSequence();
    },
    [ayahs, onAyahChange, reciter]
  );

  const play = useCallback(() => {
    if (!currentAyah || ayahs.length === 0) return;
    playAtIndex(currentIndex);
  }, [currentAyah, currentIndex, ayahs.length, playAtIndex]);

  const autoPlayDone = useRef(false);
  useEffect(() => {
    if (autoPlay && ayahs.length > 0 && !autoPlayDone.current) {
      autoPlayDone.current = true;
      play();
    }
  }, [autoPlay, ayahs.length, play]);

  const pause = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      const handler = timeUpdateHandlerRef.current;
      if (handler) {
        audio.removeEventListener("timeupdate", handler);
        timeUpdateHandlerRef.current = null;
      }
      audio.pause();
      setIsPlaying(false);
    }
  }, []);

  const playNext = useCallback(() => {
    if (currentIndex < ayahs.length - 1) {
      if (audioRef.current) audioRef.current.pause();
      const next = currentIndex + 1;
      setCurrentIndex(next);
      onAyahChange?.(next, ayahs[next]!);
      setHighlightedWordIndex(-1);
      setWords([]);
      setError(null);
      setLoading(true);
      playAtIndex(next);
    } else {
      pause();
    }
  }, [currentIndex, ayahs, onAyahChange, pause, playAtIndex]);

  // Scroll to highlighted word
  useEffect(() => {
    if (highlightedWordIndex < 0) return;
    const el = wordRefs.current.get(highlightedWordIndex);
    if (el && containerRef.current) {
      el.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    }
  }, [highlightedWordIndex]);

  // Restart when reciter changes (if playing)
  useEffect(() => {
    if (!currentAyah || !isPlaying || !audioRef.current) return;
    const audio = audioRef.current;
    const url = getAyahAudioUrl(currentAyah.surah, currentAyah.ayah, reciter);
    audio.src = url;
    audio.load();
    audio.play().catch(() => setError("Failed to play"));
  }, [reciter]);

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
    <div className={cn("space-y-4", className)}>
      {/* Controls: Play, Pause, Prev, Next, Reciter */}
      <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/30 p-2 sm:p-3">
        <div className="flex items-center gap-1">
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
                Play Recitation
              </>
            )}
          </Button>
          {ayahs.length > 1 && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (currentIndex > 0) {
                    if (audioRef.current) audioRef.current.pause();
                    const prev = currentIndex - 1;
                    setCurrentIndex(prev);
                    onAyahChange?.(prev, ayahs[prev]!);
                    setWords([]);
                    setError(null);
                    setLoading(true);
                    playAtIndex(prev);
                  }
                }}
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
          <SelectTrigger className="h-8 w-[180px] text-xs sm:h-9">
            <Headphones className="mr-1.5 h-3.5 w-3.5 shrink-0" />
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

        {currentAyah && (
          <span className="text-xs text-muted-foreground">
            {currentAyah.surah}:{currentAyah.ayah}
            {ayahs.length > 1 && ` / ${ayahs.length} ayahs`}
          </span>
        )}

        {error && <span className="text-xs text-destructive">{error}</span>}
      </div>

      {/* Word-by-word display with highlight */}
      <div
        ref={containerRef}
        className="max-h-32 overflow-y-auto rounded-lg border bg-muted/20 p-4"
      >
        <div
          dir="rtl"
          lang="ar"
          className={cn(
            "font-arabic arabic-readable text-xl sm:text-2xl",
            "flex flex-wrap gap-x-2 gap-y-1"
          )}
        >
          {words.length > 0 && currentAyah ? (
            words.map((w, i) => {
              const wordId = isBismillahWords
                ? `bismillah_${i}`
                : `${String(currentAyah.surah).padStart(3, "0")}${String(currentAyah.ayah).padStart(3, "0")}_${i}`;
              const fallbackUrl = isBismillahWords
                ? getAyahAudioUrl(1, 1, reciter)
                : getAyahAudioUrl(
                    currentAyah.surah,
                    currentAyah.ayah,
                    reciter
                  );
              return (
                <span
                  key={i}
                  ref={(el) => {
                    if (el) wordRefs.current.set(i, el);
                  }}
                  role="button"
                  tabIndex={0}
                  title="Play pronunciation"
                  onClick={() =>
                    playWordAudio(wordId, fallbackUrl, w.start).catch(() => {})
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ")
                      playWordAudio(wordId, fallbackUrl, w.start).catch(() => {});
                  }}
                  className={cn(
                    "cursor-pointer rounded px-0.5 transition-all duration-150 ease-out hover:bg-primary/10",
                    i === highlightedWordIndex
                      ? "bg-primary/20 text-primary"
                      : "text-[var(--arabic)]"
                  )}
                >
                  {w.word}
                </span>
              );
            })
          ) : (
            <span className="text-muted-foreground">
              {currentAyah?.arabic ?? ""}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
