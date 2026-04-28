"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Bookmark, Copy, Share2, Check } from "lucide-react";
import { AyahInlinePlayer } from "@/components/audio/AyahInlinePlayer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { useTranslationLanguage } from "@/contexts/TranslationContext";
import { useLearningMode } from "@/contexts/LearningModeContext";
import { getAyahNumber } from "@/lib/filters/text-filter";
import { subscribe, isThisAyahActive } from "@/lib/audio/audio-manager";
import { useSurahPlaybackContext } from "@/contexts/SurahPlaybackContext";
import {
  isBookmarked as isQuranAyahBookmarked,
  subscribeQuranBookmarks,
  toggleBookmark as toggleQuranAyahBookmark,
} from "@/lib/quran/bookmarks-storage";

interface AyahCardProps {
  ayahNumber: number | string;
  arabic: string;
  urduTranslation: string;
  englishTranslation?: string;
  surah?: number;
  /** First ayah for audio (overrides parsing from ayahNumber when set) */
  playbackAyah?: number;
  /** Last ayah when the card shows a range (multi-ayah recitation) */
  ayahEnd?: number;
  /** Per-ayah Arabic for word sync on ranges (from /api/quran/ayah) */
  ayahSegments?: { ayah: number; arabic: string }[];
  ayahIndex?: number;
  totalAyahs?: number;
  /** URL / deep-link target: subtle ring so the verse is visible after scroll. */
  deepLinkHighlight?: boolean;
  className?: string;
}

export function AyahCard({
  ayahNumber,
  arabic,
  urduTranslation,
  englishTranslation,
  surah,
  playbackAyah,
  ayahEnd,
  ayahSegments,
  ayahIndex = 0,
  totalAyahs = 0,
  deepLinkHighlight = false,
  className,
}: AyahCardProps) {
  const [copied, setCopied] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [isThisPlaying, setIsThisPlaying] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const ayahNum = playbackAyah ?? getAyahNumber(ayahNumber);
  const allowBookmark =
    surah != null && (!ayahEnd || ayahEnd === ayahNum);
  const { language } = useTranslationLanguage();
  const { state: learningState } = useLearningMode();
  const playback = useSurahPlaybackContext();

  const isActiveFromSurahPlayer =
    playback?.currentIndex === ayahIndex && !!playback?.isFullSurahMode;
  const onAyahEnd = playback?.onAyahEnd;
  const globalReciter = playback?.reciter;
  const onUserInitiatedPlay = playback?.pause;
  const onResume = playback?.resume;

  const handleNext = useCallback(() => {
    const nextId = `ayah-card-${ayahIndex + 1}`;
    document.getElementById(nextId)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [ayahIndex]);

  // Scroll into view + playing state when this ayah is active
  useEffect(() => {
    if (!surah) return;
    return subscribe((s) => {
      const active = isThisAyahActive(surah, ayahNum);
      setIsThisPlaying(active && s.isPlaying);
      if (s.isPlaying && active) {
        cardRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
  }, [surah, ayahNum]);

  useEffect(() => {
    if (!surah || !allowBookmark) return;
    const sync = () => setBookmarked(isQuranAyahBookmarked(surah, ayahNum));
    sync();
    return subscribeQuranBookmarks(sync);
  }, [surah, ayahNum, allowBookmark]);

  // Fallback: if only one translation exists, show it regardless of toggle
  const showUrdu = language === "urdu" || !englishTranslation;
  const showEnglish = language === "english" && !!englishTranslation;
  const displayTranslation = showUrdu ? urduTranslation : (showEnglish ? englishTranslation : urduTranslation);

  const refLabel =
    typeof ayahNumber === "string" && ayahNumber.startsWith("Surah ")
      ? ayahNumber
      : `آیت ${ayahNumber}`;

  const textToCopy = [arabic, urduTranslation, englishTranslation].filter(Boolean).join("\n\n");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for older browsers
      const textArea = document.createElement("textarea");
      textArea.value = textToCopy;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: refLabel,
          text: textToCopy,
        });
      } catch {
        handleCopy();
      }
    } else {
      handleCopy();
    }
  };

  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.2 }}
      className="space-y-2"
    >
      {surah ? (
        <AyahInlinePlayer
          surah={surah}
          ayah={ayahNum}
          ayahEnd={ayahEnd}
          ayahSegments={ayahSegments}
          arabic={arabic}
          cardRef={cardRef}
          compactPlayButton
          comfortableReading
          learningMode={learningState.mode === "learning" ? learningState : null}
          onNext={handleNext}
          hasNext={ayahIndex < totalAyahs - 1}
          isActiveFromSurahPlayer={isActiveFromSurahPlayer}
          onAyahEnd={onAyahEnd}
          globalReciter={globalReciter}
          onUserInitiatedPlay={onUserInitiatedPlay}
          onResume={onResume}
          render={(content, controls) => (
            <Card
              ref={cardRef}
              className={cn(
                "overflow-hidden border-border/70 transition-all duration-300",
                "hover:border-primary/25 hover:shadow-md dark:hover:shadow-glow-sm",
                (isThisPlaying || isActiveFromSurahPlayer) &&
                  "border-primary/35 bg-primary/[0.07] shadow-lg ring-2 ring-primary/25 dark:bg-primary/10",
                deepLinkHighlight &&
                  !(isThisPlaying || isActiveFromSurahPlayer) &&
                  "border-primary/40 ring-2 ring-primary/30 dark:bg-primary/[0.05]",
                className
              )}
            >
              <CardContent className="space-y-5 p-5 sm:p-7 lg:p-8">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="quran" className="font-arabic text-xs sm:text-sm">
                    {refLabel}
                  </Badge>
                  {allowBookmark ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className={cn(
                        "h-10 w-10 shrink-0 touch-manipulation",
                        bookmarked && "text-amber-600 dark:text-amber-400"
                      )}
                      aria-label={bookmarked ? "Remove bookmark" : "Bookmark ayah"}
                      onClick={() => {
                        if (surah == null) return;
                        setBookmarked(toggleQuranAyahBookmark(surah, ayahNum));
                      }}
                    >
                      <Bookmark className={cn("h-5 w-5", bookmarked && "fill-current")} />
                    </Button>
                  ) : null}
                </div>
                <div className="space-y-2">{content}</div>
                <div
                  dir={showEnglish ? "ltr" : "rtl"}
                  lang={showEnglish ? "en" : "ur"}
                  className={cn(
                    "translation-readable border-s-2 border-primary/20 ps-3.5 text-base leading-relaxed sm:text-[1.0625rem] sm:leading-8",
                    showEnglish ? "italic text-muted-foreground" : "text-foreground/90"
                  )}
                >
                  {displayTranslation}
                </div>
              </CardContent>
              <CardFooter className="flex flex-row items-center justify-between gap-2 border-t border-border/60 px-4 py-3 sm:px-6 sm:py-4 dark:border-white/10">
                <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-10 w-10 touch-manipulation"
                    onClick={handleCopy}
                    aria-label="Copy ayah text"
                  >
                    {copied ? (
                      <Check className="h-4 w-4 text-green-600" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-10 w-10 touch-manipulation"
                    onClick={handleShare}
                    aria-label="Share ayah"
                  >
                    <Share2 className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex min-w-0 shrink-0 flex-wrap items-center justify-end gap-2 sm:min-h-[2.5rem]">
                  {controls}
                </div>
              </CardFooter>
            </Card>
          )}
        />
      ) : (
        <Card
          ref={cardRef}
          className={cn(
            "transition-all duration-300 hover:shadow-md dark:hover:shadow-glow-sm",
            className
          )}
        >
          <CardContent className="space-y-5 p-5 sm:p-7 lg:p-8">
            <div className="flex items-center justify-between">
              <Badge variant="quran" className="font-arabic">
                {refLabel}
              </Badge>
            </div>
            <div
              dir="rtl"
              lang="ar"
              className="font-arabic arabic-readable text-2xl text-[var(--arabic)] sm:text-3xl"
            >
              {arabic}
            </div>
            <div
              dir={showEnglish ? "ltr" : "rtl"}
              lang={showEnglish ? "en" : "ur"}
              className={cn(
                "translation-readable border-s-2 border-primary/20 ps-3.5 text-base leading-relaxed sm:text-[1.0625rem] sm:leading-8",
                showEnglish ? "italic text-muted-foreground" : "text-foreground/90"
              )}
            >
              {displayTranslation}
            </div>
          </CardContent>
          <CardFooter className="flex items-center justify-between gap-2 border-t border-border/60 px-4 py-3 sm:px-6 sm:py-4 dark:border-white/10">
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={handleCopy}
                aria-label="Copy"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-green-600" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={handleShare}
                aria-label="Share"
              >
                <Share2 className="h-4 w-4" />
              </Button>
            </div>
          </CardFooter>
        </Card>
      )}
    </motion.div>
  );
}
