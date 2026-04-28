"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Skeleton } from "@/components/ui/skeleton";
import { useTranslationLanguage } from "@/contexts/TranslationContext";
import { cn } from "@/lib/utils";
import { quranSurahDeepHref } from "@/lib/references/quran-links";
import { isUrduTextDuplicateOfArabic } from "@/lib/hadith/translation-sanitize";

interface QuranRef {
  surah: number;
  ayah: number;
  reference: string;
  excerpt?: string;
}

interface HadithSearchQuery {
  query: string;
  collection?: string;
}

interface QuranHadithRefsProps {
  relatedQuran?: QuranRef[];
  relatedHadith?: Array<{ reference: string; text: string }>;
  hadithSearchQueries?: HadithSearchQuery[];
  /** Personality-scoped relevance: passed as `rel` to /api/search for hadith rows. */
  hadithRelevanceAnchors?: string[];
}

interface FetchedAyah {
  surah: number;
  ayah: number;
  arabic: string;
  urduTranslation: string;
  englishTranslation?: string;
  reference: string;
}

interface SearchResult {
  type: "quran" | "hadith";
  arabic?: string;
  urduTranslation?: string;
  englishTranslation?: string;
  reference?: string;
  ref?: string;
}

const EMPTY_QURAN: QuranRef[] = [];
const EMPTY_HADITH_QUERIES: HadithSearchQuery[] = [];

export function QuranHadithRefs({
  relatedQuran = EMPTY_QURAN,
  relatedHadith = [],
  hadithSearchQueries = EMPTY_HADITH_QUERIES,
  hadithRelevanceAnchors,
}: QuranHadithRefsProps) {
  const { language } = useTranslationLanguage();
  const [quranData, setQuranData] = useState<Record<string, FetchedAyah | null>>({});
  const [hadithData, setHadithData] = useState<Record<string, SearchResult[]>>({});
  const [loading, setLoading] = useState(true);

  const showUrdu = language === "urdu";
  const showEnglish = language === "english";

  // Stable dependency keys to avoid "Maximum update depth" when parent passes new array refs
  const relatedQuranKey = JSON.stringify(relatedQuran.map((r) => `${r.surah}:${r.ayah}`));
  const hadithQueriesKey = JSON.stringify(
    hadithSearchQueries.map((q) => `${q.query}:${q.collection ?? ""}`)
  );
  const anchorsKey = JSON.stringify(
    (hadithRelevanceAnchors ?? []).map((a) => a.trim()).filter(Boolean)
  );
  const fetchKey = `${relatedQuranKey}::${hadithQueriesKey}::${anchorsKey}`;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    const fetchAll = async () => {
      const quranMap: Record<string, FetchedAyah | null> = {};
      for (const ref of relatedQuran) {
        try {
          const res = await fetch(
            `/api/quran/ayah?surah=${ref.surah}&ayah=${ref.ayah}`
          );
          if (res.ok) {
            const data = (await res.json()) as FetchedAyah;
            quranMap[`${ref.surah}:${ref.ayah}`] = data;
          } else {
            quranMap[`${ref.surah}:${ref.ayah}`] = null;
          }
        } catch {
          quranMap[`${ref.surah}:${ref.ayah}`] = null;
        }
      }
      if (cancelled) return;
      setQuranData(quranMap);

      const hadithMap: Record<string, SearchResult[]> = {};
      for (const { query, collection } of hadithSearchQueries) {
        try {
          const params = new URLSearchParams({ q: query, type: "hadith" });
          if (collection) params.set("collection", collection);
          for (const a of hadithRelevanceAnchors ?? []) {
            const t = a.trim();
            if (t.length >= 2) params.append("rel", t);
          }
          const res = await fetch(`/api/search?${params}`);
          if (res.ok) {
            const data = (await res.json()) as { results?: SearchResult[] };
            hadithMap[query] = data.results?.filter((r) => r.type === "hadith") ?? [];
          } else {
            hadithMap[query] = [];
          }
        } catch {
          hadithMap[query] = [];
        }
      }
      if (cancelled) return;
      setHadithData(hadithMap);
    };

    void fetchAll().finally(() => {
      if (!cancelled) setLoading(false);
    });

    return () => {
      cancelled = true;
    };
    // fetchKey is derived from relatedQuran + hadithSearchQueries; avoids unstable array ref deps
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchKey]);

  if (relatedQuran.length === 0 && hadithSearchQueries.length === 0 && relatedHadith.length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          No Quran or Hadith references listed.
        </CardContent>
      </Card>
    );
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  const defaultAccordion =
    relatedQuran.length > 0 ? "quran" : hadithSearchQueries.length > 0 || relatedHadith.length > 0 ? "hadith" : undefined;

  return (
    <Accordion
      type="single"
      collapsible
      className="w-full"
      defaultValue={defaultAccordion}
    >
      {relatedQuran.length > 0 && (
        <AccordionItem value="quran">
          <AccordionTrigger className="text-base font-semibold">
            Quran References (from our platform)
          </AccordionTrigger>
          <AccordionContent className="text-base">
            <ul className="space-y-3 sm:space-y-4">
              {relatedQuran.map((ref) => {
                const key = `${ref.surah}:${ref.ayah}`;
                const fetched = quranData[key];
                return (
                  <li key={key} className="rounded-lg border p-3 sm:p-4 min-w-0 overflow-hidden">
                    <Link
                      href={quranSurahDeepHref(ref.surah, ref.ayah)}
                      scroll={false}
                      className="block font-bold text-base text-primary hover:underline"
                    >
                      {ref.reference}
                    </Link>
                    {fetched ? (
                      <div className="mt-3 space-y-2">
                        <div
                          dir="rtl"
                          lang="ar"
                          className="font-arabic arabic-readable text-lg sm:text-xl font-medium text-[var(--arabic)] break-words"
                        >
                          {fetched.arabic}
                        </div>
                        <div
                          dir={showEnglish ? "ltr" : "rtl"}
                          lang={showEnglish ? "en" : "ur"}
                          className={cn(
                            "translation-readable text-base sm:text-lg leading-relaxed text-foreground/95 font-semibold",
                            showEnglish && "italic"
                          )}
                        >
                          {showUrdu
                            ? fetched.urduTranslation
                            : fetched.englishTranslation || fetched.urduTranslation}
                        </div>
                      </div>
                    ) : (
                      ref.excerpt && (
                        <p className="mt-2 text-base font-medium text-foreground/90 italic">
                          {ref.excerpt}
                        </p>
                      )
                    )}
                  </li>
                );
              })}
            </ul>
          </AccordionContent>
        </AccordionItem>
      )}

      {(hadithSearchQueries.length > 0 || relatedHadith.length > 0) && (
        <AccordionItem value="hadith">
          <AccordionTrigger className="text-base font-semibold">Hadith References</AccordionTrigger>
          <AccordionContent className="text-base">
            <ul className="space-y-3 sm:space-y-4">
              {relatedHadith.map((h, i) => (
                <li key={`static-${i}`} className="rounded-lg border p-3 sm:p-4 min-w-0 overflow-hidden">
                  <p className="font-bold text-base text-foreground">{h.reference}</p>
                  <p className="translation-readable mt-3 text-base sm:text-lg text-foreground/95 font-semibold leading-relaxed">
                    {h.text}
                  </p>
                </li>
              ))}
              {hadithSearchQueries.map(({ query }) => {
                const results = hadithData[query] ?? [];
                return results.length > 0 ? (
                  results.slice(0, 5).map((r, i) => {
                    const urH = (r.urduTranslation ?? "").trim();
                    const arH = (r.arabic ?? "").trim();
                    const urOk = isUrduTextDuplicateOfArabic(urH, arH) ? "" : urH;
                    const trH = showUrdu
                      ? urOk || (r.englishTranslation ?? "").trim() || ""
                      : (r.englishTranslation ?? "").trim() || urOk;
                    return (
                    <li key={`${query}-${i}`} className="rounded-lg border p-3 sm:p-4 min-w-0 overflow-hidden">
                      <p className="font-bold text-base text-foreground">{r.reference ?? r.ref}</p>
                      {r.arabic && (
                        <div
                          dir="rtl"
                          lang="ar"
                          className="mt-3 font-arabic arabic-readable text-lg sm:text-xl font-medium text-[var(--arabic)]"
                        >
                          {r.arabic}
                        </div>
                      )}
                      <div
                        dir={showEnglish ? "ltr" : "rtl"}
                        lang={showEnglish ? "en" : "ur"}
                        className={cn(
                          "translation-readable mt-3 border-t border-border/50 pt-3 text-base sm:text-lg leading-relaxed text-foreground/95 font-semibold",
                          showEnglish && "italic"
                        )}
                      >
                        {trH}
                      </div>
                    </li>
                    );
                  })
                ) : (
                  <li key={query} className="rounded-lg border p-3 sm:p-4 text-muted-foreground text-sm break-words">
                    No hadiths matched for &quot;{query}&quot; in the text corpus. If you have not
                    ingested yet, run <code className="rounded bg-muted px-1">npm run ingest:hadith
                    all</code>, then for semantic / faster search:{" "}
                    <code className="rounded bg-muted px-1">npm run preprocess</code> and{" "}
                    <code className="rounded bg-muted px-1">npm run rebuild-index</code>.
                  </li>
                );
              })}
            </ul>
          </AccordionContent>
        </AccordionItem>
      )}
    </Accordion>
  );
}
