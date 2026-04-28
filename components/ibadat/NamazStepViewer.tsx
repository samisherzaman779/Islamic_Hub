"use client";

import { memo, useState, useEffect } from "react";
import { Play, Loader2, Pause } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HadithVoicePlayer } from "@/components/audio/HadithVoicePlayer";
import { cn } from "@/lib/utils";

export interface NamazVisualStep {
  step: number;
  title: string;
  arabic: string;
  urdu: string;
  english: string;
  image: string;
  audioType: "quran" | "tts";
  surah?: number;
  ayahRange?: [number, number];
}

interface NamazStepViewerProps {
  step: NamazVisualStep;
  stepIndex: number;
  totalSteps: number;
  translationLang: "urdu" | "english";
  onPlayQuran?: (surah: number, ayahRange: [number, number]) => void;
  isQuranPlaying?: boolean;
  isQuranLoading?: boolean;
  onStopQuran?: () => void;
  onTtsComplete?: () => void;
  autoPlayTts?: boolean;
  /** Preload step image (smoother Auto sequence). */
  imageLoadEager?: boolean;
  /**
   * Folder under `public` for step images, e.g. `/images/namaz/hanafi` vs `/images/namaz/jafari`.
   * Defaults to `/images/namaz` (flat filenames) for backwards compatibility.
   */
  imageBasePath?: string;
  className?: string;
  priority?: boolean;
}

function NamazStepViewerInner({
  step,
  stepIndex,
  totalSteps,
  translationLang,
  onPlayQuran,
  isQuranPlaying = false,
  isQuranLoading = false,
  onStopQuran,
  onTtsComplete,
  autoPlayTts = false,
  imageLoadEager = false,
  imageBasePath = "/images/namaz",
  className,
}: NamazStepViewerProps) {
  const showEnglish = translationLang === "english";
  const displayTranslation = showEnglish ? step.english : step.urdu;
  const base =
    step.image.startsWith("/") ? "" : imageBasePath.replace(/\/$/, "");
  const imagePath = step.image.startsWith("/")
    ? step.image
    : `${base}/${step.image}`;
  const isDisplayableImage = /\.(png|jfif|jpg|jpeg|svg|webp)$/i.test(
    step.image
  );
  const [imageError, setImageError] = useState(false);
  useEffect(() => {
    setImageError(false);
  }, [step.step, step.image]);

  const handlePlay = () => {
    if (step.audioType === "quran" && step.surah && step.ayahRange && onPlayQuran) {
      if (isQuranPlaying || isQuranLoading) {
        onStopQuran?.();
      } else {
        onPlayQuran(step.surah, step.ayahRange);
      }
    }
  };

  const isQuranStep = step.audioType === "quran" && step.surah && step.ayahRange;

  return (
    <div className={cn("space-y-4 sm:space-y-6 min-w-0", className)}>
      {/* Full-width immersive image - only .png/.jfif/.jpg shown, no SVG */}
      <div className="w-full min-h-[200px] h-[280px] sm:h-[380px] relative rounded-xl sm:rounded-2xl overflow-hidden shadow-lg sm:shadow-xl bg-muted flex items-center justify-center">
        {isDisplayableImage && !imageError ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imagePath}
              alt={step.title}
              className="object-contain w-full h-full p-3 sm:p-10 transition-transform duration-500 hover:scale-[1.02]"
              loading={imageLoadEager ? "eager" : "lazy"}
              onError={() => setImageError(true)}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />
          </>
        ) : (
          <div className="flex flex-col items-center justify-center gap-3 text-center px-6">
            <div className="w-20 h-20 rounded-full bg-muted-foreground/10 flex items-center justify-center">
              <span className="text-3xl text-muted-foreground/50">🕌</span>
            </div>
            <div>
              <p className="font-medium text-foreground">{step.title}</p>
              <p className="text-sm text-muted-foreground mt-1">
                Add image: <code className="text-xs bg-muted px-1.5 py-0.5 rounded">{step.image}</code>
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Centered text content */}
      <div className="text-center space-y-3 sm:space-y-4 px-1 sm:px-2">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-center gap-1 sm:gap-2">
          <span className="text-xs sm:text-sm text-muted-foreground font-medium">
            Step {stepIndex + 1} / {totalSteps}
          </span>
          <span className="hidden sm:inline text-muted-foreground">·</span>
          <h2 className="text-lg sm:text-xl font-semibold leading-snug px-1">{step.title}</h2>
        </div>

        <div
          dir="rtl"
          lang="ar"
          className="font-arabic arabic-readable text-xl sm:text-2xl md:text-3xl text-[var(--arabic)] leading-relaxed sm:leading-loose break-words px-1"
        >
          {step.arabic}
        </div>

        <div
          dir={showEnglish ? "ltr" : "rtl"}
          lang={showEnglish ? "en" : "ur"}
          className={cn(
            "translation-readable text-muted-foreground text-sm sm:text-base md:text-lg px-1",
            showEnglish && "italic"
          )}
        >
          {displayTranslation}
        </div>

        {/* Audio controls */}
        <div className="flex justify-center pt-2 px-2">
          {isQuranStep ? (
            <Button
              variant="outline"
              size="sm"
              onClick={handlePlay}
              disabled={isQuranLoading}
              className="gap-1.5 min-h-[44px] sm:min-h-9 w-full max-w-xs"
              aria-label={isQuranPlaying ? "Pause" : "Play recitation"}
            >
              {isQuranLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading...
                </>
              ) : isQuranPlaying ? (
                <>
                  <Pause className="h-4 w-4" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  Listen
                </>
              )}
            </Button>
          ) : (
            <HadithVoicePlayer
              arabic={step.arabic}
              translation=""
              lang={showEnglish ? "en" : "ur"}
              arabicOnly
              namazVisualGuide
              onComplete={onTtsComplete}
              autoPlay={autoPlayTts}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export const NamazStepViewer = memo(NamazStepViewerInner);
