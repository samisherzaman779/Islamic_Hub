"use client";

import { useRef, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Bookmark } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { AyahInlinePlayer } from "@/components/audio/AyahInlinePlayer";
import { usePagePlaybackContext } from "@/contexts/PagePlaybackContext";
import { cn } from "@/lib/utils";
import { useTranslationLanguage } from "@/contexts/TranslationContext";
import { honorProphetMuhammadFull } from "@/lib/islamic/salawat";
import {
  isBookmarked as isQuranAyahBookmarked,
  subscribeQuranBookmarks,
  toggleBookmark as toggleQuranAyahBookmark,
} from "@/lib/quran/bookmarks-storage";

interface AyahEntry {
  surah: number;
  ayah: number;
  arabic: string;
  urduTranslation: string;
  englishTranslation?: string;
}

interface QuranPageViewProps {
  page: number;
  ayahs: AyahEntry[];
  surah?: { number: number; arabic: string; transliteration: string } | null;
  juz?: number | null;
  className?: string;
}

function PageAyahBlock({
  ayah,
  index,
  displayTranslation,
  showEnglish,
}: {
  ayah: AyahEntry;
  index: number;
  displayTranslation: string;
  showEnglish: boolean;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const playback = usePagePlaybackContext();
  const ayahNum = typeof ayah.ayah === "number" ? ayah.ayah : parseInt(String(ayah.ayah), 10) || 1;
  const [bookmarked, setBookmarked] = useState(false);
  const isActiveFromPagePlayer =
    playback?.currentIndex === index && !!playback?.isFullPageMode;

  useEffect(() => {
    const sync = () => setBookmarked(isQuranAyahBookmarked(ayah.surah, ayahNum));
    sync();
    return subscribeQuranBookmarks(sync);
  }, [ayah.surah, ayahNum]);

  return (
    <motion.div
      id={`ayah-page-${index}`}
      ref={cardRef}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: index * 0.03, duration: 0.2 }}
      className={cn(
        "border-b border-border/50 pb-5 pt-1 transition-all last:border-b-0 last:pb-0",
        isActiveFromPagePlayer &&
          "rounded-lg border border-primary/30 bg-primary/[0.07] px-2 py-2.5 -mx-0.5 shadow-sm dark:bg-primary/10 sm:rounded-xl sm:px-3 sm:py-3 sm:-mx-1"
      )}
    >
      <AyahInlinePlayer
        surah={ayah.surah}
        ayah={ayahNum}
        arabic={ayah.arabic}
        cardRef={cardRef}
        compactPlayButton
        isActiveFromSurahPlayer={isActiveFromPagePlayer}
        onAyahEnd={playback?.onAyahEnd}
        globalReciter={playback?.reciter}
        onUserInitiatedPlay={playback?.pause}
        onResume={playback?.resume}
        render={(content, controls) => (
          <div className="flex gap-2 sm:gap-4">
            <div className="flex shrink-0 flex-col items-center pt-1">{controls}</div>
            <div className="min-w-0 flex-1 space-y-3">
              <div className="flex items-start justify-end gap-1.5 sm:gap-3">
                <div className="min-w-0 flex-1 text-right">{content}</div>
                <div className="flex shrink-0 flex-col items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className={cn(
                      "h-8 w-8 touch-manipulation sm:h-9 sm:w-9",
                      bookmarked && "text-amber-600 dark:text-amber-400"
                    )}
                    aria-label={bookmarked ? "Remove bookmark" : "Bookmark ayah"}
                    onClick={() =>
                      setBookmarked(toggleQuranAyahBookmark(ayah.surah, ayahNum))
                    }
                  >
                    <Bookmark className={cn("h-4 w-4 sm:h-[18px] sm:w-[18px]", bookmarked && "fill-current")} />
                  </Button>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/12 text-xs font-semibold tabular-nums text-primary ring-1 ring-primary/25 sm:h-10 sm:w-10 sm:text-sm">
                    {ayah.ayah}
                  </span>
                </div>
              </div>
              <div
                dir={showEnglish ? "ltr" : "rtl"}
                lang={showEnglish ? "en" : "ur"}
                className={cn(
                  "translation-readable border-s-2 border-primary/25 ps-2.5 text-[0.9375rem] leading-relaxed sm:ps-3 sm:text-base sm:leading-7",
                  showEnglish ? "italic text-muted-foreground" : "text-foreground/92"
                )}
              >
                {displayTranslation}
              </div>
            </div>
          </div>
        )}
      />
    </motion.div>
  );
}

export function QuranPageView({
  page,
  ayahs,
  surah,
  juz,
  className = "",
}: QuranPageViewProps) {
  const { language } = useTranslationLanguage();

  return (
    <motion.div
      key={page}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={className}
    >
      <Card className="w-full overflow-hidden border-primary/25 shadow-xl dark:border-primary/35 dark:shadow-[0_0_40px_-12px_rgba(0,209,160,0.12)]">
        <div className="h-1 w-full bg-gradient-to-r from-transparent via-primary/45 to-transparent" />

        {/* Header: Surah name + Page number */}
        <CardHeader className="px-2.5 pb-3 pt-4 sm:px-6 sm:pb-4 sm:pt-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
              {surah && (
                <span
                  dir="rtl"
                  lang="ar"
                  className="font-arabic text-base sm:text-lg lg:text-xl text-muted-foreground truncate"
                >
                  سُورَةُ {honorProphetMuhammadFull(surah.arabic)}
                </span>
              )}
              {surah && (
                <Badge variant="outline" className="font-arabic">
                  {honorProphetMuhammadFull(surah.transliteration)}
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-3">
              <Badge variant="quran" className="text-base px-3 py-1">
                Page {page}
              </Badge>
            </div>
          </div>
        </CardHeader>

        {/* Juz / Para indicator */}
        {juz != null && (
          <>
            <Separator />
            <div className="bg-muted/30 px-2.5 py-2 text-center sm:px-6 sm:py-3 lg:px-8">
              <span className="font-arabic text-xs sm:text-sm font-medium text-primary">
                پارہ {juz} · Para {juz}
              </span>
            </div>
          </>
        )}

        <Separator />

        {/* Ayahs content */}
        <CardContent className="space-y-0 px-2.5 py-4 sm:px-6 sm:py-7 lg:px-8 lg:py-8">
          {ayahs.map((a, i) => {
            const showUrdu = language === "urdu" || !a.englishTranslation;
            const showEnglish = language === "english" && !!a.englishTranslation;
            const displayTranslation: string = showUrdu
              ? a.urduTranslation
              : showEnglish
                ? (a.englishTranslation ?? a.urduTranslation)
                : a.urduTranslation;
            return (
              <PageAyahBlock
                key={`${a.surah}-${a.ayah}-${i}`}
                ayah={a}
                index={i}
                displayTranslation={displayTranslation}
                showEnglish={showEnglish}
              />
            );
          })}
        </CardContent>

        {/* Decorative bottom bar */}
        <div className="h-1 w-full bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
      </Card>
    </motion.div>
  );
}
