"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { HadithVoicePlayer } from "@/components/audio/HadithVoicePlayer";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { useTranslationLanguage } from "@/contexts/TranslationContext";
import { highlightTermsInText } from "@/lib/text/highlight";
import { quranSurahDeepHref } from "@/lib/references/quran-links";
import { isUrduTextDuplicateOfArabic } from "@/lib/hadith/translation-sanitize";
import { Bookmark, Loader2 } from "lucide-react";
import {
  isBookmarked,
  subscribeBookmarks,
  toggleBookmark as toggleHadithBookmark,
} from "@/lib/hadith/bookmarks-storage";

interface RelatedResponse {
  relatedHadiths: Array<{
    reference: string;
    arabic: string;
    urduTranslation: string;
    reason: string;
  }>;
  relatedAyahs: Array<{
    surah: number;
    ayah: number;
    arabic: string;
    urduTranslation: string;
    score: number;
  }>;
}

interface HadithCardProps {
  reference: string;
  arabic: string;
  urduTranslation: string;
  englishTranslation?: string;
  collection?: string;
  /** URL slug for related-content API (e.g. sahih-bukhari). */
  collectionId?: string;
  sect?: "sunni" | "jafri";
  grade?: string;
  chapter?: string;
  narrator?: string;
  topic?: string;
  keywords?: string[];
  /** When set (e.g. active search), highlight these terms in the translation. Not from metadata keywords. */
  highlightTerms?: string[];
  className?: string;
  /** Slim header metadata + larger type — e.g. full-hadith preview under a collection heading. */
  variant?: "default" | "compact";
  /** Opened via ?num= deep link — ring so the card is visible after scroll. */
  deepLinkHighlight?: boolean;
}

export function HadithCard({
  reference,
  arabic,
  urduTranslation,
  englishTranslation,
  collection,
  collectionId,
  sect,
  grade,
  chapter,
  narrator,
  topic,
  keywords,
  highlightTerms,
  className,
  variant = "default",
  deepLinkHighlight = false,
}: HadithCardProps) {
  const { language } = useTranslationLanguage();
  const [bookmarked, setBookmarked] = useState(false);
  const [relatedOpen, setRelatedOpen] = useState(false);
  const [related, setRelated] = useState<RelatedResponse | null>(null);
  const [loadingRel, setLoadingRel] = useState(false);

  useEffect(() => {
    const sync = () => setBookmarked(isBookmarked(collectionId, reference));
    sync();
    return subscribeBookmarks(sync);
  }, [collectionId, reference]);

  const toggleBookmark = () => {
    setBookmarked(toggleHadithBookmark(collectionId, reference));
  };

  const loadRelated = useCallback(() => {
    if (!collectionId) return;
    setLoadingRel(true);
    const params = new URLSearchParams();
    params.set("collectionId", collectionId);
    params.set("excludeRef", reference);
    if (topic) params.set("topic", topic);
    if (narrator) params.set("narrator", narrator);
    if (keywords?.length) params.set("keywords", keywords.join(","));
    fetch(`/api/hadith/related?${params.toString()}`)
      .then((r) => r.json())
      .then((data: RelatedResponse) => setRelated(data))
      .catch(() => setRelated({ relatedHadiths: [], relatedAyahs: [] }))
      .finally(() => setLoadingRel(false));
  }, [collectionId, reference, topic, narrator, keywords]);

  const isEnglishUi = language === "english";
  const hasEnglish = Boolean(englishTranslation?.trim());
  const urduTrim = urduTranslation?.trim() ?? "";
  /** Ingest sometimes stored Arabic in the Urdu slot (`urdu || arabic`); treat as no Urdu. */
  const urduForDisplay = isUrduTextDuplicateOfArabic(urduTrim, arabic) ? "" : urduTrim;
  /** No real Urdu (missing or duplicate slot): show English in Urdu mode when available. */
  const showingEnglishAsUrduFallback =
    !isEnglishUi && !urduForDisplay && hasEnglish;
  /** When English is selected but no English text exists (e.g. Jafari JSON with no Urdu slot), do not fall back to the preprocess Urdu placeholder. */
  const displayText = isEnglishUi
    ? hasEnglish
      ? englishTranslation!.trim()
      : "English translation is not available for this hadith."
    : urduForDisplay || (showingEnglishAsUrduFallback ? englishTranslation!.trim() : "");
  const voiceLang = isEnglishUi || showingEnglishAsUrduFallback ? "en" : "ur";
  const highlightList = highlightTerms?.filter((k) => k.length >= 2);
  const isCompact = variant === "compact";

  const metaHeaderCompact = (
    <div className="flex items-start justify-between gap-3 border-b border-border/60 pb-4 dark:border-white/10">
      <div className="min-w-0 flex-1 space-y-2">
        <p className="font-mono text-sm font-semibold tracking-tight text-primary sm:text-base">
          {reference}
        </p>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          {sect != null && (
            <span className="capitalize">{sect === "jafri" ? "Jafari" : "Sunni"}</span>
          )}
          {grade != null && grade !== "" && grade !== "Unknown" && (
            <>
              <span aria-hidden className="text-muted-foreground/60">
                ·
              </span>
              <span>{grade}</span>
            </>
          )}
          {chapter ? (
            <>
              <span aria-hidden className="text-muted-foreground/60">
                ·
              </span>
              <span className="max-w-[min(100%,14rem)] truncate" title={chapter}>
                {chapter}
              </span>
            </>
          ) : null}
          {narrator ? (
            <>
              <span aria-hidden className="text-muted-foreground/60">
                ·
              </span>
              <span className="max-w-[min(100%,12rem)] truncate" title={narrator}>
                {narrator}
              </span>
            </>
          ) : null}
        </div>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={cn("h-10 w-10 shrink-0 touch-manipulation", bookmarked && "text-amber-600 dark:text-amber-400")}
        aria-label={bookmarked ? "Remove bookmark" : "Bookmark hadith"}
        onClick={toggleBookmark}
      >
        <Bookmark className={cn("h-5 w-5", bookmarked && "fill-current")} />
      </Button>
    </div>
  );

  const metaHeaderDefault = (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="hadith" className="font-arabic font-medium">
          {collection ?? "حدیث"}
        </Badge>
        {chapter ? (
          <Badge variant="outline" className="max-w-[220px] truncate text-xs font-normal">
            {chapter}
          </Badge>
        ) : null}
        {sect && (
          <Badge variant="outline" className="text-xs capitalize">
            {sect === "jafri" ? "Jafari" : "Sunni"}
          </Badge>
        )}
        {grade != null && grade !== "" && (
          <Badge
            variant={grade === "Unknown" ? "outline" : "secondary"}
            className="text-xs"
          >
            {grade}
          </Badge>
        )}
        {narrator ? (
          <Badge variant="secondary" className="max-w-[200px] truncate text-xs font-normal">
            {narrator}
          </Badge>
        ) : null}
        <span className="text-sm text-muted-foreground">{reference}</span>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={cn("shrink-0", bookmarked && "text-amber-600 dark:text-amber-400")}
        aria-label={bookmarked ? "Remove bookmark" : "Bookmark hadith"}
        onClick={toggleBookmark}
      >
        <Bookmark className={cn("h-4 w-4", bookmarked && "fill-current")} />
      </Button>
    </div>
  );

  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.2 }}
      className="scroll-mt-4"
    >
      <Card
        className={cn(
          "transition-all duration-300 hover:shadow-md dark:hover:shadow-glow-sm border-primary/20 dark:border-primary/30",
          deepLinkHighlight && "ring-2 ring-primary/35 shadow-md dark:ring-primary/40",
          className
        )}
      >
        <div className="h-1 w-full bg-gradient-to-r from-transparent via-primary/40 to-transparent rounded-t-xl" />
        <CardContent className={cn("space-y-4 pt-5", isCompact ? "p-5 sm:p-7" : "p-6")}>
          {isCompact ? metaHeaderCompact : metaHeaderDefault}
          {topic ? (
            <p className="text-xs font-medium text-muted-foreground">
              Topic: <span className="text-foreground">{topic}</span>
            </p>
          ) : null}
          {arabic && (
            <div
              dir="rtl"
              lang="ar"
              className={cn(
                "font-arabic arabic-readable leading-[1.85] tracking-wide text-[var(--arabic)]",
                isCompact
                  ? "text-2xl sm:text-[1.75rem] md:text-3xl"
                  : "text-xl sm:text-2xl"
              )}
            >
              {arabic}
            </div>
          )}
          {showingEnglishAsUrduFallback && (
            <p className="text-xs text-muted-foreground border-l-2 border-amber-500/50 pl-2">
              Urdu is not in the online export. Run{" "}
              <code className="rounded bg-muted px-1 text-[10px]">npm run fill:jafri-urdu</code>{" "}
              (Groq), then preprocess — or read English below.
            </p>
          )}
          <div
            dir={isEnglishUi || showingEnglishAsUrduFallback ? "ltr" : "rtl"}
            lang={voiceLang}
            className={cn(
              "translation-readable text-muted-foreground leading-relaxed",
              isCompact ? "text-base sm:text-lg sm:leading-8" : "text-sm sm:text-base",
              (isEnglishUi || showingEnglishAsUrduFallback) && hasEnglish && "italic",
              isCompact && !displayText?.trim() && "text-muted-foreground/80 italic"
            )}
          >
            {highlightList?.length
              ? highlightTermsInText(displayText, highlightList)
              : displayText || (isCompact ? "Translation not available for this preview." : "")}
          </div>
          <HadithVoicePlayer
            arabic={arabic}
            translation={displayText}
            lang={voiceLang}
            className="mt-3"
          />
          {collectionId && (
            <div className="border-t border-border/60 pt-3">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 px-2 text-xs text-muted-foreground"
                onClick={() => {
                  if (!relatedOpen) {
                    setRelatedOpen(true);
                    if (!related && !loadingRel) loadRelated();
                  } else {
                    setRelatedOpen(false);
                  }
                }}
              >
                {relatedOpen ? "Hide related" : "Related content"}
              </Button>
              {relatedOpen && (
                <div className="mt-3 space-y-4 text-sm">
                  {loadingRel && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Loading…
                    </div>
                  )}
                  {!loadingRel && related && (
                    <>
                      {related.relatedHadiths.length > 0 && (
                        <div>
                          <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">
                            Related hadiths
                          </p>
                          <ul className="space-y-2">
                            {related.relatedHadiths.map((h) => (
                              <li
                                key={h.reference}
                                className="rounded-lg border border-border/50 bg-muted/20 px-3 py-2"
                              >
                                <p className="text-xs text-muted-foreground">
                                  {h.reference}{" "}
                                  <span className="text-[10px]">({h.reason})</span>
                                </p>
                                <p dir="rtl" className="font-arabic mt-1 line-clamp-2 text-sm">
                                  {h.arabic}
                                </p>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {related.relatedAyahs.length > 0 && (
                        <div>
                          <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">
                            Quran (keyword overlap)
                          </p>
                          <ul className="space-y-2">
                            {related.relatedAyahs.map((a) => (
                              <li key={`${a.surah}:${a.ayah}`}>
                                <Link
                                  href={quranSurahDeepHref(a.surah, a.ayah)}
                                  scroll={false}
                                  className="text-primary underline-offset-4 hover:underline"
                                >
                                  {a.surah}:{a.ayah}
                                </Link>
                                <p dir="rtl" className="font-arabic mt-1 line-clamp-2 text-sm">
                                  {a.arabic}
                                </p>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {related.relatedHadiths.length === 0 &&
                        related.relatedAyahs.length === 0 && (
                          <p className="text-muted-foreground">
                            No related items found for this metadata.
                          </p>
                        )}
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
