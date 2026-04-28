"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { NamazStepViewer, type NamazVisualStep } from "./NamazStepViewer";
import { useTranslationLanguage } from "@/contexts/TranslationContext";
import { playAyahRange } from "@/lib/audio/namaz-quran-audio";
import { playNamazSpeechInUserGesture, playNamazArabicAuto } from "@/lib/audio/namaz-tts";
import { cn } from "@/lib/utils";

/** Call from a click handler so async TTS (Auto mode) is allowed (Chrome/Edge user-activation). */
function unlockSpeechSynthesisInUserGesture(): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    const s = window.speechSynthesis;
    s.cancel();
    s.getVoices();
    s.resume?.();
  } catch {
    /* ignore */
  }
}

interface NamazVisualPrayer {
  id: string;
  name: string;
  nameUrdu: string;
  rakat: number;
  steps: NamazVisualStep[];
}

interface NamazGuidePlayerProps {
  prayers: NamazVisualPrayer[];
  /** e.g. `/images/namaz/hanafi` or `/images/namaz/jafari` — distinct visuals per madhhab */
  imageBasePath?: string;
  className?: string;
}

export function NamazGuidePlayer({
  prayers,
  imageBasePath = "/images/namaz/hanafi",
  className,
}: NamazGuidePlayerProps) {
  const [activePrayerId, setActivePrayerId] = useState<string | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [autoMode, setAutoMode] = useState(false);
  const [quranPlaying, setQuranPlaying] = useState(false);
  const [quranLoading, setQuranLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const stopQuranRef = useRef<(() => void) | null>(null);

  const { language: translationLang } = useTranslationLanguage();

  const activePrayer = prayers.find((p) => p.id === activePrayerId) ?? prayers[0];
  const steps = activePrayer?.steps ?? [];
  const currentStep = steps[stepIndex];
  const totalSteps = steps.length;

  useEffect(() => {
    if (!activePrayerId && prayers.length > 0) {
      setActivePrayerId(prayers[0]!.id);
    }
  }, [activePrayerId, prayers]);

  useEffect(() => {
    setStepIndex(0);
  }, [activePrayerId]);

  const goNext = useCallback(() => {
    setStepIndex((i) => Math.min(i + 1, totalSteps - 1));
  }, [totalSteps]);

  const goPrev = useCallback(() => {
    setStepIndex((i) => Math.max(i - 1, 0));
  }, []);

  const stopQuran = useCallback(() => {
    stopQuranRef.current?.();
    stopQuranRef.current = null;
    setQuranPlaying(false);
    setQuranLoading(false);
  }, []);

  const stepIndexRef = useRef(stepIndex);
  stepIndexRef.current = stepIndex;

  const autoModeRef = useRef(autoMode);
  autoModeRef.current = autoMode;

  const advanceWhenReady = useCallback(
    (playedAtStep: number) => {
      if (
        autoModeRef.current &&
        stepIndexRef.current === playedAtStep &&
        playedAtStep < totalSteps - 1
      ) {
        setStepIndex((i) => i + 1);
      }
    },
    [totalSteps]
  );

  const playQuran = useCallback(
    (surah: number, ayahRange: [number, number]) => {
      stopQuran();
      const playedAtStep = stepIndexRef.current;
      if (!audioRef.current) audioRef.current = new Audio();
      setQuranLoading(true);
      const cleanup = playAyahRange(audioRef.current, {
        surah,
        ayahRange,
        onStart: () => setQuranLoading(false),
        onEnd: () => {
          setQuranPlaying(false);
          setQuranLoading(false);
          stopQuranRef.current = null;
          advanceWhenReady(playedAtStep);
        },
      });
      stopQuranRef.current = cleanup;
      setQuranPlaying(true);
    },
    [advanceWhenReady, stopQuran]
  );

  const handleTtsComplete = useCallback(() => {
    if (!autoModeRef.current || stepIndexRef.current >= totalSteps - 1) return;
    goNext();
  }, [totalSteps, goNext]);

  const handleTtsCompleteRef = useRef(handleTtsComplete);
  handleTtsCompleteRef.current = handleTtsComplete;

  /** Auto TTS for steps 1+ — single utterance; `consumed` blocks duplicate onend/onerror. */
  useEffect(() => {
    if (!autoMode) return;
    if (!currentStep || currentStep.audioType !== "tts") return;
    if (stepIndex === 0) return;

    const idx = stepIndex;
    let consumed = false;
    let cancelSpeak: (() => void) | undefined;
    const startTimer = window.setTimeout(() => {
      cancelSpeak = playNamazArabicAuto({
        text: currentStep.arabic ?? "",
        onComplete: () => {
          if (consumed) return;
          if (stepIndexRef.current !== idx) return;
          if (!autoModeRef.current) return;
          consumed = true;
          handleTtsCompleteRef.current();
        },
      });
    }, 0);

    return () => {
      window.clearTimeout(startTimer);
      cancelSpeak?.();
    };
  }, [
    autoMode,
    stepIndex,
    activePrayerId,
    currentStep?.audioType,
    currentStep?.arabic,
  ]);

  const lastAutoPlayedRef = useRef<number>(-1);
  useEffect(() => {
    if (
      autoMode &&
      currentStep?.audioType === "quran" &&
      currentStep.surah &&
      currentStep.ayahRange &&
      lastAutoPlayedRef.current !== stepIndex &&
      !quranPlaying &&
      !quranLoading
    ) {
      lastAutoPlayedRef.current = stepIndex;
      const [start, end] = currentStep.ayahRange;
      const surah = currentStep.surah!;
      const targetStep = stepIndex;
      const tid = setTimeout(() => {
        if (stepIndexRef.current === targetStep) playQuran(surah, [start, end]);
      }, 50);
      return () => clearTimeout(tid);
    }
    if (!autoMode) lastAutoPlayedRef.current = -1;
  }, [autoMode, stepIndex, activePrayerId, currentStep?.audioType, currentStep?.surah, currentStep?.ayahRange, quranPlaying, quranLoading, playQuran]);

  useEffect(() => {
    return () => {
      stopQuran();
    };
  }, [stopQuran]);

  if (prayers.length === 0) return null;

  return (
    <div className={cn("space-y-4 min-w-0", className)}>
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 w-full">
        {prayers.map((p) => (
          <Button
            key={p.id}
            variant={activePrayerId === p.id ? "secondary" : "outline"}
            size="sm"
            className="min-h-[44px] h-auto py-2 justify-center sm:min-h-0"
            onClick={() => setActivePrayerId(p.id)}
          >
            <span className="truncate max-w-[7rem] sm:max-w-none">{p.name}</span>
            <Badge variant="secondary" className="ml-1.5 text-[10px] sm:text-xs shrink-0">
              {p.rakat} R
            </Badge>
          </Button>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <span className="text-sm text-muted-foreground font-medium">
          Step {stepIndex + 1} / {totalSteps}
        </span>
        <div className="flex items-center justify-center sm:justify-end gap-2 flex-wrap">
          <Button
            variant={autoMode ? "secondary" : "outline"}
            size="sm"
            className="min-h-[44px] sm:min-h-9 px-4"
            onClick={() => {
              const next = !autoMode;
              if (next) {
                unlockSpeechSynthesisInUserGesture();
                lastAutoPlayedRef.current = -1;
                const prayer = prayers.find((p) => p.id === activePrayerId) ?? prayers[0];
                const first = prayer?.steps?.[0];
                setAutoMode(true);
                setStepIndex(0);
                stepIndexRef.current = 0;
                // First TTS step must start in this click — Web Speech API blocks deferred auto-play.
                if (first?.audioType === "tts") {
                  let firstDone = false;
                  playNamazSpeechInUserGesture({
                    arabic: first.arabic ?? "",
                    translation: "",
                    lang: translationLang === "english" ? "en" : "ur",
                    arabicOnly: true,
                    onComplete: () => {
                      if (firstDone) return;
                      if (stepIndexRef.current !== 0) return;
                      firstDone = true;
                      handleTtsCompleteRef.current();
                    },
                  });
                }
              } else {
                setAutoMode(false);
                if (typeof window !== "undefined" && "speechSynthesis" in window) {
                  window.speechSynthesis.cancel();
                }
              }
            }}
          >
            {autoMode ? (
              <>
                <Play className="h-4 w-4 mr-1.5" />
                Auto
              </>
            ) : (
              "Auto"
            )}
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-11 w-11 sm:h-9 sm:w-9 shrink-0"
            onClick={goPrev}
            disabled={stepIndex === 0}
            aria-label="Previous step"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-11 w-11 sm:h-9 sm:w-9 shrink-0"
            onClick={goNext}
            disabled={stepIndex >= totalSteps - 1}
            aria-label="Next step"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="w-full h-2.5 bg-muted rounded-full overflow-hidden">
        <motion.div
          className="h-full bg-primary rounded-full"
          initial={false}
          animate={{ width: `${((stepIndex + 1) / totalSteps) * 100}%` }}
          transition={{ duration: 0.3, ease: "easeInOut" }}
        />
      </div>

      <div className="max-w-4xl mx-auto px-0 sm:px-4 min-w-0">
        {autoMode ? (
          currentStep && (
            <div key={`${activePrayerId}-${stepIndex}`} className="min-w-0">
              <NamazStepViewer
                step={currentStep}
                stepIndex={stepIndex}
                totalSteps={totalSteps}
                translationLang={translationLang}
                onPlayQuran={playQuran}
                isQuranPlaying={quranPlaying}
                isQuranLoading={quranLoading}
                onStopQuran={stopQuran}
                onTtsComplete={undefined}
                imageLoadEager
                imageBasePath={imageBasePath}
                autoPlayTts={false}
              />
            </div>
          )
        ) : (
          <AnimatePresence mode="wait">
            {currentStep && (
              <motion.div
                key={`${activePrayerId}-${stepIndex}`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
              >
                <NamazStepViewer
                  step={currentStep}
                  stepIndex={stepIndex}
                  totalSteps={totalSteps}
                  translationLang={translationLang}
                  onPlayQuran={playQuran}
                  isQuranPlaying={quranPlaying}
                  isQuranLoading={quranLoading}
                  onStopQuran={stopQuran}
                  onTtsComplete={handleTtsComplete}
                  imageLoadEager={false}
                  imageBasePath={imageBasePath}
                  autoPlayTts={false}
                />
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
