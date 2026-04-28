"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Play, Pause, Loader2, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getPlaybackUrls, type ReciterId } from "@/lib/audio/quran-audio";
import { splitBismillahFromAyah, stripBismillahFromText } from "@/lib/quran/bismillah";
import { findWordAtTime, parseArabicWords, type WordWithTiming } from "@/lib/audio/quran-segments";
import { loadBismillahTiming, loadAyahTiming } from "@/lib/audio/quran-timing";
import {
  subscribe,
  stop,
  setStopHandler,
  registerActiveAudio,
  setPlaying,
  stopPreviousIfDifferent,
  isThisAyahActive,
  isPaused,
} from "@/lib/audio/audio-manager";
import type { LearningModeState } from "@/contexts/LearningModeContext";
import { useReciter } from "@/contexts/ReciterContext";
import { cn } from "@/lib/utils";

/** One MP3 segment with timing metadata (multi-ayah ranges). */
type PlaybackSegmentPlan = {
  url: string;
  phase: "bismillah" | "ayah";
  timingSurah: number;
  timingAyah: number;
  textForTiming: string;
};

function buildMultiAyahPlan(
  surah: number,
  ayahStart: number,
  ayahEnd: number,
  reciter: ReciterId,
  ayahSegments: { ayah: number; arabic: string }[]
): PlaybackSegmentPlan[] {
  const segByAyah = new Map(ayahSegments.map((s) => [s.ayah, s.arabic]));
  const out: PlaybackSegmentPlan[] = [];
  for (let a = ayahStart; a <= ayahEnd; a++) {
    const raw = (segByAyah.get(a) ?? "").trim();
    const urls = getPlaybackUrls(surah, a, reciter);
    if (urls.length === 2) {
      out.push({
        url: urls[0]!,
        phase: "bismillah",
        timingSurah: 1,
        timingAyah: 1,
        textForTiming: "",
      });
      const ayahText = stripBismillahFromText(raw) || raw;
      out.push({
        url: urls[1]!,
        phase: "ayah",
        timingSurah: surah,
        timingAyah: a,
        textForTiming: ayahText,
      });
    } else {
      let text = raw;
      if (!(surah === 1 && a === 1)) {
        text = stripBismillahFromText(raw) || raw;
      }
      out.push({
        url: urls[0]!,
        phase: "ayah",
        timingSurah: surah,
        timingAyah: a,
        textForTiming: text,
      });
    }
  }
  return out;
}

interface AyahInlinePlayerProps {
  surah: number;
  ayah: number;
  /** When set and > ayah, play consecutive ayahs (e.g. full Surah Al-Fatiha 1–7) */
  ayahEnd?: number;
  /** Per-ayah Arabic from API — required for word highlighting on ranges */
  ayahSegments?: { ayah: number; arabic: string }[];
  arabic: string;
  cardRef?: React.RefObject<HTMLDivElement | null>;
  reciter?: ReciterId;
  globalReciter?: ReciterId;
  learningMode?: LearningModeState | null;
  onNext?: () => void;
  hasNext?: boolean;
  isActiveFromSurahPlayer?: boolean;
  onAyahEnd?: () => void;
  onUserInitiatedPlay?: () => void;
  onResume?: () => void;
  className?: string;
  /** When provided, parent controls layout - receives (content, controls) to place controls outside card */
  render?: (content: React.ReactNode, controls: React.ReactNode) => React.ReactNode;
  /** Icon-only play/pause (e.g. full-page mushaf) — label stays for screen readers */
  compactPlayButton?: boolean;
  /** Larger Arabic line height / font steps (e.g. surah reading column) */
  comfortableReading?: boolean;
}

function shuffleArray<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

export function AyahInlinePlayer({
  surah,
  ayah,
  ayahEnd,
  ayahSegments,
  arabic,
  cardRef,
  reciter: reciterProp = "Alafasy_128kbps",
  globalReciter,
  learningMode,
  onNext,
  hasNext = false,
  isActiveFromSurahPlayer = false,
  onAyahEnd,
  onUserInitiatedPlay,
  onResume,
  className,
  render: renderProp,
  compactPlayButton = false,
  comfortableReading = false,
}: AyahInlinePlayerProps) {
  const { reciter: contextReciter } = useReciter();
  const reciter = globalReciter ?? reciterProp ?? contextReciter;
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const wordRefs = useRef<Map<number, HTMLSpanElement>>(new Map());
  const wordsRef = useRef<WordWithTiming[]>([]);
  const timeUpdateHandlerRef = useRef<(() => void) | null>(null);
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  /** Cumulative duration of finished segments (multi-ayah + ayahSegments) */
  const segmentTimelineOffsetRef = useRef(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [words, setWords] = useState<WordWithTiming[]>([]);
  const [highlightedWordIndex, setHighlightedWordIndex] = useState(-1);
  const [isBismillahPhase, setIsBismillahPhase] = useState(false);
  const [waitingForNext, setWaitingForNext] = useState(false);
  const [revealedWords, setRevealedWords] = useState<Set<number>>(new Set());
  const [hiddenIndices, setHiddenIndices] = useState<Set<number>>(new Set());
  const [testInputs, setTestInputs] = useState<Record<number, string>>({});
  const [testResults, setTestResults] = useState<Record<number, boolean>>({});

  const isLearning = learningMode?.mode === "learning";
  const subMode = learningMode?.subMode ?? null;
  const slowMode = learningMode?.slowMode ?? false;

  const rangeEnd = ayahEnd != null && ayahEnd >= ayah ? ayahEnd : ayah;
  const multiAyahPlayback = rangeEnd > ayah;
  const multiAyahHighlight =
    multiAyahPlayback && Array.isArray(ayahSegments) && ayahSegments.length > 0;

  const { bismillah, ayahOnly } = splitBismillahFromAyah(surah, ayah, arabic);
  // Surah 1 Ayah 1 IS the Bismillah - do NOT strip, or we get empty text
  const cleanAyahText =
    surah === 1 && ayah === 1
      ? (ayahOnly || arabic)
      : stripBismillahFromText(ayahOnly || arabic);
  const textForTiming = cleanAyahText || ayahOnly || arabic;

  const displayWords = useMemo(
    () => parseArabicWords(cleanAyahText),
    [cleanAyahText]
  );

  useEffect(() => {
    if (!isLearning || displayWords.length === 0) return;
    if (subMode === "memorize") {
      const count = Math.max(2, Math.floor(displayWords.length * 0.4));
      const indices = shuffleArray(displayWords.map((_, i) => i)).slice(0, count);
      setHiddenIndices(new Set(indices));
      setRevealedWords(new Set());
    } else if (subMode === "test") {
      const count = Math.min(3, Math.max(2, Math.floor(displayWords.length * 0.25)));
      const indices = shuffleArray(displayWords.map((_, i) => i)).slice(0, count);
      setHiddenIndices(new Set(indices));
      setTestInputs({});
      setTestResults({});
    } else {
      setHiddenIndices(new Set());
    }
  }, [isLearning, subMode, cleanAyahText]);

  const doStop = useCallback(() => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
    const audio = audioRef.current;
    if (audio) {
      const h = timeUpdateHandlerRef.current;
      if (h) {
        audio.removeEventListener("timeupdate", h);
        timeUpdateHandlerRef.current = null;
      }
      audio.pause();
      audio.src = "";
    }
    setWords([]);
    wordsRef.current = [];
    setHighlightedWordIndex(-1);
    setIsPlaying(false);
    setLoading(false);
    setWaitingForNext(false);
    segmentTimelineOffsetRef.current = 0;
    setStopHandler(null, null);
  }, []);

  // Only register stop handler when we start playing; clear on unmount if we're active
  useEffect(() => {
    return () => {
      if (isThisAyahActive(surah, ayah)) {
        setStopHandler(null, null);
        doStop();
      }
    };
  }, [surah, ayah, doStop]);

  useEffect(() => {
    return subscribe((s) => {
      const active = isThisAyahActive(surah, ayah);
      setIsPlaying(active && s.isPlaying);
      if (!active) {
        setWords([]);
        setHighlightedWordIndex(-1);
        setLoading(false);
      }
    });
  }, [surah, ayah]);

  useEffect(() => {
    wordsRef.current = words;
  }, [words]);

  const toggle = useCallback(() => {
    if (isPlaying || loading) {
      doStop();
      stop();
      return;
    }

    stop();
    stopPreviousIfDifferent(surah, ayah);
    if (!audioRef.current) audioRef.current = new Audio();
    setStopHandler(doStop, audioRef.current);
    setPlaying(surah, ayah, true);
    setLoading(true);
    setHighlightedWordIndex(-1);
    setWords([]);
    wordsRef.current = [];
    segmentTimelineOffsetRef.current = 0;

    const playbackPlan = multiAyahHighlight
      ? buildMultiAyahPlan(surah, ayah, rangeEnd, reciter, ayahSegments!)
      : null;
    const usingPlan = playbackPlan != null;

    const urls: string[] = [];
    if (!usingPlan) {
      if (multiAyahPlayback) {
        for (let a = ayah; a <= rangeEnd; a++) {
          urls.push(...getPlaybackUrls(surah, a, reciter));
        }
      } else {
        urls.push(...getPlaybackUrls(surah, ayah, reciter));
      }
    }

    const audio = audioRef.current!;
    let urlIndex = 0;
    const segmentCount = usingPlan ? playbackPlan.length : urls.length;

    const playNextInSequence = () => {
      if (urlIndex >= segmentCount) {
        setPlaying(surah, ayah, false);
        onAyahEnd?.();
        doStop();
        return;
      }

      audio.src = usingPlan ? playbackPlan[urlIndex]!.url : urls[urlIndex]!;
      audio.load();
      if (!usingPlan) {
        setWords([]);
        setHighlightedWordIndex(-1);
      } else {
        setHighlightedWordIndex(-1);
      }

      const onLoadedMetadata = async () => {
        const segmentIdx = urlIndex;
        const d = audio.duration;
        let w: WordWithTiming[];
        if (usingPlan) {
          const seg = playbackPlan[segmentIdx]!;
          const offset = segmentTimelineOffsetRef.current;
          if (seg.phase === "bismillah") {
            w = await loadBismillahTiming(d);
          } else {
            w = await loadAyahTiming(seg.timingSurah, seg.timingAyah, seg.textForTiming, d);
          }
          const globalW = w.map((word) => ({
            ...word,
            start: word.start + offset,
            end: word.end + offset,
          }));
          wordsRef.current = [...wordsRef.current, ...globalW];
          setWords((prev) => [...prev, ...globalW]);
          setIsBismillahPhase(false);
        } else if (multiAyahPlayback) {
          w = [];
          setIsBismillahPhase(false);
          wordsRef.current = w;
          setWords(w);
        } else if (segmentIdx === 0 && urls.length > 1) {
          w = await loadBismillahTiming(d);
          setIsBismillahPhase(true);
          wordsRef.current = w;
          setWords(w);
        } else {
          w = await loadAyahTiming(surah, ayah, textForTiming, d);
          setIsBismillahPhase(false);
          wordsRef.current = w;
          setWords(w);
        }
      };

      const updateHighlight = () => {
        const wr = wordsRef.current;
        if (!wr.length) return;
        const t = usingPlan
          ? segmentTimelineOffsetRef.current + audio.currentTime
          : audio.currentTime;
        const idx = findWordAtTime(wr, t);
        setHighlightedWordIndex(idx);
      };

      const onTimeUpdate = updateHighlight;

      if (timeUpdateHandlerRef.current) {
        audio.removeEventListener("timeupdate", timeUpdateHandlerRef.current);
      }
      timeUpdateHandlerRef.current = onTimeUpdate;

      const intervalMs = 50;
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = setInterval(updateHighlight, intervalMs);

      const onCanPlay = () => {
        if (slowMode) audio.playbackRate = 0.75;
        setLoading(false);
        registerActiveAudio(audio);
        audio.play().then(() => setPlaying(surah, ayah, true)).catch(() => {
          setPlaying(surah, ayah, false);
          doStop();
        });
      };

      const onEnded = () => {
        if (pollIntervalRef.current) {
          clearInterval(pollIntervalRef.current);
          pollIntervalRef.current = null;
        }
        if (subMode === "repeat" && urlIndex === segmentCount - 1) {
          setPlaying(surah, ayah, false);
          setWaitingForNext(true);
          return;
        }
        if (usingPlan) {
          segmentTimelineOffsetRef.current += audio.duration;
        }
        urlIndex++;
        playNextInSequence();
      };

      const onError = () => {
        if (pollIntervalRef.current) {
          clearInterval(pollIntervalRef.current);
          pollIntervalRef.current = null;
        }
        setPlaying(surah, ayah, false);
        doStop();
      };

      audio.addEventListener("loadedmetadata", onLoadedMetadata, { once: true });
      audio.addEventListener("canplay", onCanPlay, { once: true });
      audio.addEventListener("timeupdate", onTimeUpdate);
      audio.addEventListener("ended", onEnded, { once: true });
      audio.addEventListener("error", onError, { once: true });
    };

    playNextInSequence();
  }, [
    surah,
    ayah,
    ayahEnd,
    ayahSegments,
    rangeEnd,
    multiAyahPlayback,
    multiAyahHighlight,
    reciter,
    textForTiming,
    isPlaying,
    loading,
    doStop,
    onAyahEnd,
  ]);

  // Autoplay when this ayah is active from surah player (skip if paused - user will resume from bar)
  useEffect(() => {
    if (isActiveFromSurahPlayer && !isPlaying && !loading && !isPaused()) {
      toggle();
    }
  }, [isActiveFromSurahPlayer]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (highlightedWordIndex >= 0) {
      const el = wordRefs.current.get(highlightedWordIndex);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
      } else if (cardRef?.current) {
        cardRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  }, [highlightedWordIndex, cardRef]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const handleRevealWord = useCallback((i: number) => {
    setRevealedWords((prev) => new Set(prev).add(i));
  }, []);

  const handleTestInput = useCallback((i: number, value: string) => {
    setTestInputs((prev) => ({ ...prev, [i]: value }));
  }, []);

  const ayahArabicClass = comfortableReading
    ? "text-2xl sm:text-3xl text-[var(--arabic)]"
    : "text-xl sm:text-2xl text-[var(--arabic)]";
  const bismillahArabicClass = comfortableReading
    ? "text-3xl sm:text-4xl text-primary/95"
    : "text-2xl sm:text-3xl text-primary/95";

  const handleCheckTest = useCallback(() => {
    const results: Record<number, boolean> = {};
    hiddenIndices.forEach((i) => {
      const userAnswer = (testInputs[i] ?? "").trim().replace(/\s+/g, " ");
      const correct = (displayWords[i] ?? "").trim().replace(/\s+/g, " ");
      results[i] = userAnswer === correct;
    });
    setTestResults(results);
  }, [hiddenIndices, testInputs, displayWords]);

  const renderWords = (w: WordWithTiming[], phase: "bismillah" | "ayah") => (
    <span
      dir="rtl"
      lang="ar"
      className={cn(
        "font-arabic arabic-readable inline-flex flex-wrap gap-x-1 gap-y-0.5",
        phase === "bismillah" ? bismillahArabicClass : ayahArabicClass
      )}
    >
      {w.map((word, i) => (
        <span
          key={i}
          ref={(el) => { if (el) wordRefs.current.set(i, el); }}
          className={cn(
            "transition-all duration-200 ease-out rounded px-0.5 inline-block",
            i === highlightedWordIndex
              ? "bg-primary/25 text-primary scale-105"
              : "text-inherit scale-100"
          )}
        >
          {word.word}
        </span>
      ))}
    </span>
  );

  const renderMemorizeWords = () => (
    <span
      dir="rtl"
      lang="ar"
      className={cn(
        "font-arabic arabic-readable inline-flex flex-wrap gap-x-1 gap-y-0.5",
        ayahArabicClass
      )}
    >
      {displayWords.map((word, i) => {
        const isHidden = hiddenIndices.has(i) && !revealedWords.has(i);
        return (
          <span
            key={i}
            onClick={() => isHidden && handleRevealWord(i)}
            className={cn(
              "transition-all duration-200 rounded px-0.5 inline-block cursor-pointer",
              isHidden && "bg-muted text-transparent hover:bg-primary/20 hover:text-inherit select-none"
            )}
          >
            {isHidden ? "•••" : word}
          </span>
        );
      })}
    </span>
  );

  const renderTestWords = () => (
    <span
      dir="rtl"
      lang="ar"
      className={cn(
        "font-arabic arabic-readable inline-flex flex-wrap items-center gap-x-1 gap-y-2",
        ayahArabicClass
      )}
    >
      {displayWords.map((word, i) => {
        const isHidden = hiddenIndices.has(i);
        const result = testResults[i];
        if (isHidden) {
          return (
            <span key={i} className="inline-flex items-center gap-1">
              <Input
                dir="rtl"
                lang="ar"
                value={testInputs[i] ?? ""}
                onChange={(e) => handleTestInput(i, e.target.value)}
                className={cn(
                  "h-8 w-24 font-arabic text-center",
                  result === true && "border-green-500 bg-green-500/10",
                  result === false && "border-destructive bg-destructive/10"
                )}
                placeholder="..."
              />
              {result !== undefined && (
                <span className={result ? "text-green-600" : "text-destructive"}>
                  {result ? "✓" : "✗"}
                </span>
              )}
            </span>
          );
        }
        return <span key={i}>{word}</span>;
      })}
    </span>
  );

  const mainContent = (
    <>
      {/* Bismillah block - when ayah 1, surah 2-114 */}
      {bismillah && (
        <div className="flex flex-col items-center gap-2 py-3 my-2 border-y border-primary/20">
          {words.length > 0 && isBismillahPhase ? (
            renderWords(words, "bismillah")
          ) : (
            <span dir="rtl" lang="ar" className={cn("font-arabic", bismillahArabicClass)}>
              {bismillah}
            </span>
          )}
        </div>
      )}

      {/* Ayah block - always show clean text (no Bismillah duplication) */}
      <div dir="rtl" lang="ar" className={cn("font-arabic arabic-readable", ayahArabicClass)}>
        {multiAyahHighlight && words.length > 0 ? (
          renderWords(words, "ayah")
        ) : subMode === "memorize" && displayWords.length > 0 ? (
          isPlaying && words.length > 0 && !isBismillahPhase
            ? renderWords(words, "ayah")
            : renderMemorizeWords()
        ) : subMode === "test" && displayWords.length > 0 ? (
          renderTestWords()
        ) : words.length > 0 && !isBismillahPhase ? (
          renderWords(words, "ayah")
        ) : (
          cleanAyahText
        )}
      </div>
    </>
  );

  const controlsContent = (
    <div className="flex flex-wrap items-center gap-2">
      {waitingForNext ? (
        <Button
          variant="default"
          size={compactPlayButton ? "icon" : "sm"}
          onClick={() => {
            setWaitingForNext(false);
            doStop();
            onNext?.();
          }}
          className={cn("gap-1.5", compactPlayButton && "h-10 w-10 shrink-0")}
          disabled={!hasNext}
          aria-label="Next ayah"
        >
          <ChevronRight className="h-4 w-4" />
          {!compactPlayButton && <span>Next Ayah</span>}
        </Button>
      ) : (
        <Button
          variant="outline"
          size={compactPlayButton ? "icon" : "sm"}
          onClick={() => {
            if (isPlaying) {
              onUserInitiatedPlay?.();
              toggle();
            } else if (isActiveFromSurahPlayer && isPaused() && onResume) {
              onResume();
            } else {
              onUserInitiatedPlay?.();
              toggle();
            }
          }}
          disabled={loading}
          className={cn(
            compactPlayButton ? "h-10 w-10 shrink-0 rounded-full border-primary/25" : "gap-1.5",
            isPlaying && "border-primary/40 bg-primary/10 ring-2 ring-primary/25"
          )}
          aria-label={loading ? "Loading audio" : isPlaying ? "Pause recitation" : "Play recitation"}
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {!compactPlayButton && <span>Loading...</span>}
            </>
          ) : isPlaying ? (
            <>
              <Pause className="h-4 w-4" />
              {!compactPlayButton && <span>Pause</span>}
            </>
          ) : (
            <>
              <Play className="h-4 w-4" />
              {!compactPlayButton && <span>Play Recitation</span>}
            </>
          )}
        </Button>
      )}
      {subMode === "test" && displayWords.length > 0 && (
        <Button variant="outline" size="sm" onClick={handleCheckTest}>
          Check Answer
        </Button>
      )}
      {isPlaying && !waitingForNext && (
        <span className="text-xs text-primary font-medium">Playing...</span>
      )}
    </div>
  );

  if (renderProp) {
    return <>{renderProp(mainContent, controlsContent)}</>;
  }

  return (
    <div className={cn("space-y-2", className)}>
      {mainContent}
      {controlsContent}
    </div>
  );
}
