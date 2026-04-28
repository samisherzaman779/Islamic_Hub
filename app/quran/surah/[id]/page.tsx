"use client";

import { useEffect, useLayoutEffect, useState, useMemo, useRef } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ArrowLeft, BookOpen, LayoutList } from "lucide-react";
import { AyahCard } from "@/components/cards/AyahCard";
import { EmptyState } from "@/components/cards/EmptyState";
import { LearningModeProvider } from "@/contexts/LearningModeContext";
import { ReciterProvider } from "@/contexts/ReciterContext";
import { SurahPlaybackProvider } from "@/contexts/SurahPlaybackContext";
import { LearningModeToggle } from "@/components/quran/LearningModeToggle";
import { SurahPlayerBar } from "@/components/audio/SurahPlayerBar";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { FilterInput } from "@/components/filters/FilterInput";
import { matchesText, getAyahNumber } from "@/lib/filters/text-filter";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { honorProphetMuhammadFull } from "@/lib/islamic/salawat";

interface SurahInfo {
  number: number;
  arabic: string;
  transliteration: string;
  ayahCount: number;
}

interface AyahEntry {
  ayahNumber: number | string;
  ayahStart?: number;
  ayahEnd?: number;
  arabic: string;
  urduTranslation: string;
  englishTranslation?: string;
}

export default function SurahPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const id = parseInt(String(params.id), 10);
  const [surahs, setSurahs] = useState<SurahInfo[]>([]);
  const [ayahs, setAyahs] = useState<AyahEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingSurah, setLoadingSurah] = useState(true);
  const [ayahFilter, setAyahFilter] = useState("");
  const [surahSheetOpen, setSurahSheetOpen] = useState(false);
  const contentScrollRef = useRef<HTMLDivElement>(null);
  const lastAyahDeepLinkKey = useRef<string | null>(null);

  const targetAyahFromUrl = useMemo(() => {
    const raw = searchParams.get("ayah");
    if (raw == null || raw === "") return null;
    const n = parseInt(raw, 10);
    return Number.isFinite(n) && n >= 1 ? n : null;
  }, [searchParams]);

  /** Deep link: reset filter once per surah+ayah URL so the target verse is in the list. */
  useLayoutEffect(() => {
    const raw = searchParams.get("ayah");
    const key = raw ? `${id}:${raw}` : null;
    if (key && key !== lastAyahDeepLinkKey.current) {
      setAyahFilter("");
      lastAyahDeepLinkKey.current = key;
    }
    if (!raw) lastAyahDeepLinkKey.current = null;
  }, [id, searchParams]);

  useEffect(() => {
    fetch("/api/quran/surahs")
      .then((res) => res.json())
      .then((data) => {
        if (data.surahs) setSurahs(data.surahs);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (isNaN(id) || id < 1 || id > 114) return;
    setLoadingSurah(true);
    contentScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    fetch(`/api/quran/surahs/${id}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.ayahs) setAyahs(data.ayahs);
      })
      .finally(() => setLoadingSurah(false));
  }, [id]);

  const currentSurahInfo = surahs.find((s) => s.number === id);

  const filteredAyahs = useMemo(() => {
    if (!ayahFilter.trim()) return ayahs;
    const q = ayahFilter.trim();
    const rangeMatch = q.match(/^(\d+)\s*-\s*(\d+)$/);
    if (rangeMatch) {
      const start = parseInt(rangeMatch[1]!, 10);
      const end = parseInt(rangeMatch[2]!, 10);
      return ayahs.filter((a) => {
        const num = getAyahNumber(a.ayahNumber);
        return num >= start && num <= end;
      });
    }
    const exactNum = parseInt(q, 10);
    if (!isNaN(exactNum)) {
      return ayahs.filter((a) => getAyahNumber(a.ayahNumber) === exactNum);
    }
    return ayahs.filter(
      (a) =>
        matchesText(a.arabic, q) ||
        matchesText(a.urduTranslation, q) ||
        (a.englishTranslation && matchesText(a.englishTranslation, q))
    );
  }, [ayahs, ayahFilter]);

  useEffect(() => {
    if (targetAyahFromUrl == null || loadingSurah) return;
    const present = filteredAyahs.some((a) => getAyahNumber(a.ayahNumber) === targetAyahFromUrl);
    if (!present) return;
    let cancelled = false;
    const raf = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (cancelled) return;
        const root = contentScrollRef.current;
        if (!root) return;
        const el = root.querySelector<HTMLElement>(`[data-ayah-row="${targetAyahFromUrl}"]`);
        el?.scrollIntoView({ block: "center", behavior: "smooth" });
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [targetAyahFromUrl, loadingSurah, filteredAyahs, id]);

  const surahList = (
    <nav className="space-y-0.5 p-2" aria-label="All surahs">
      {surahs.map((s) => (
        <Link
          key={s.number}
          href={`/quran/surah/${s.number}`}
          onClick={() => setSurahSheetOpen(false)}
          className={cn(
            "flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm transition-colors",
            "hover:bg-muted",
            id === s.number
              ? "border-s-4 border-primary bg-primary/12 font-medium text-primary"
              : "border-s-4 border-transparent text-foreground/85"
          )}
        >
          <span className="w-6 shrink-0 tabular-nums text-xs text-muted-foreground">{s.number}</span>
          <span className="min-w-0 flex-1 truncate font-arabic text-base leading-tight">
            {honorProphetMuhammadFull(s.arabic)}
          </span>
          <span className="shrink-0 text-xs text-muted-foreground">{s.ayahCount}</span>
        </Link>
      ))}
    </nav>
  );

  return (
    <ReciterProvider>
      <div className="flex h-[calc(100dvh-5rem)] min-h-[360px] overflow-hidden sm:h-[calc(100dvh-6rem)] sm:min-h-[400px] lg:h-[calc(100dvh-8rem)]">
        {/* Desktop sidebar */}
        <aside className="hidden w-56 shrink-0 flex-col overflow-hidden border-r bg-muted/25 dark:border-white/10 lg:flex xl:w-64">
          <div className="shrink-0 border-b bg-background/95 px-3 py-4 dark:border-white/10">
            <Link href="/quran">
              <Button variant="ghost" size="sm" className="mb-3 w-full justify-start gap-2">
                <ArrowLeft className="h-4 w-4" />
                All Surahs
              </Button>
            </Link>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Surahs</h2>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">{loading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 15 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : (
            surahList
          )}</div>
        </aside>

        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <div className="shrink-0 border-b bg-background px-2 py-2 dark:border-white/10 sm:px-5 sm:py-3">
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 sm:gap-3 xl:max-w-7xl lg:flex-row lg:items-center lg:justify-between lg:gap-4">
              <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                <Link href="/quran">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-9 w-9 shrink-0 border-primary/20 bg-background/80 dark:bg-secondary/80 lg:h-10 lg:w-10 lg:hidden"
                    aria-label="Back to Quran index"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </Button>
                </Link>
                {/* Mobile: one compact line — avoid tall hero */}
                <div className="min-w-0 flex-1 lg:hidden">
                  <p className="sr-only">Surah</p>
                  <h1 className="truncate text-sm font-semibold leading-snug text-foreground">
                    {currentSurahInfo
                      ? honorProphetMuhammadFull(currentSurahInfo.transliteration)
                      : loading
                        ? "…"
                        : "Quran"}
                  </h1>
                  <p className="truncate text-[11px] leading-tight text-muted-foreground" dir="rtl" lang="ar">
                    {currentSurahInfo
                      ? `${honorProphetMuhammadFull(currentSurahInfo.arabic)} · ${currentSurahInfo.ayahCount} ayahs`
                      : "Quran"}
                  </p>
                </div>
                {/* Desktop / lg+: compact gradient card */}
                <div className="hidden min-w-0 flex-1 rounded-xl border border-primary/15 bg-gradient-to-br from-primary/[0.06] to-transparent px-3 py-2.5 dark:border-white/10 dark:from-primary/[0.09] lg:block lg:max-w-xl xl:max-w-2xl">
                  <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground sm:text-xs">
                    Surah
                  </p>
                  <h1 className="text-balance text-base font-bold leading-tight sm:text-lg">
                    {currentSurahInfo
                      ? honorProphetMuhammadFull(currentSurahInfo.transliteration)
                      : loading
                        ? "…"
                        : "Quran"}
                  </h1>
                  <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                    {currentSurahInfo
                      ? `${honorProphetMuhammadFull(currentSurahInfo.arabic)} · ${currentSurahInfo.ayahCount} ayahs`
                      : "Read with translation · audio · learning tools"}
                  </p>
                </div>
              </div>

              {surahs.length > 0 && (
                <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center lg:max-w-md">
                  <Sheet open={surahSheetOpen} onOpenChange={setSurahSheetOpen}>
                    <SheetTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-9 w-full gap-1.5 border-primary/25 text-xs sm:h-10 sm:gap-2 sm:text-sm lg:hidden"
                      >
                        <LayoutList className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden />
                        Browse
                      </Button>
                    </SheetTrigger>
                    <SheetContent side="left" className="flex w-[min(100vw-1rem,22rem)] flex-col p-0">
                      <SheetHeader className="border-b border-border px-4 py-4 text-left dark:border-white/10">
                        <SheetTitle>Jump to surah</SheetTitle>
                        <p className="text-xs text-muted-foreground">114 surahs</p>
                      </SheetHeader>
                      <div className="min-h-0 flex-1 overflow-y-auto">{loading ? (
                        <div className="space-y-2 p-4">
                          {Array.from({ length: 12 }).map((_, i) => (
                            <Skeleton key={i} className="h-11 w-full" />
                          ))}
                        </div>
                      ) : (
                        surahList
                      )}</div>
                    </SheetContent>
                  </Sheet>
                  <Select
                    value={String(id)}
                    onValueChange={(v) => {
                      window.location.href = `/quran/surah/${v}`;
                    }}
                  >
                    <SelectTrigger className="hidden h-9 w-full border-primary/20 bg-background text-sm dark:bg-secondary/50 sm:flex sm:h-10 sm:min-w-[12rem] md:min-w-[14rem]">
                      <SelectValue placeholder="Quick jump" />
                    </SelectTrigger>
                    <SelectContent>
                      {surahs.map((s) => (
                        <SelectItem key={s.number} value={String(s.number)}>
                          {s.number}. {honorProphetMuhammadFull(s.transliteration)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          </div>

          <div ref={contentScrollRef} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
            <div className="mx-auto w-full max-w-6xl px-2 py-2 sm:px-6 sm:py-6 lg:px-8 xl:max-w-7xl">
              {loadingSurah ? (
                <div className="space-y-3 sm:space-y-4">
                  <Skeleton className="hidden h-24 w-full rounded-2xl lg:block" />
                  <Skeleton className="h-10 w-full rounded-lg sm:h-11" />
                  <Skeleton className="h-24 w-full rounded-xl sm:h-32" />
                  <Skeleton className="h-24 w-full rounded-xl sm:h-32" />
                </div>
              ) : ayahs.length === 0 && id ? (
                <EmptyState
                  title="No content"
                  description="This surah has no data yet. Ensure raw Quran JSON is in data/raw/ and run npm run preprocess."
                  actionLabel="View Setup"
                  actionHref="/"
                />
              ) : (
                <LearningModeProvider>
                  <SurahPlaybackProvider surahId={id} totalAyahs={filteredAyahs.length}>
                    <>
                      {currentSurahInfo && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3 }}
                          className="mb-3 hidden lg:mb-6 lg:block"
                        >
                          <Card className="overflow-hidden border-primary/25 shadow-sm dark:border-primary/35 dark:shadow-[0_0_40px_-14px_rgba(0,209,160,0.1)]">
                            <div className="h-1 w-full bg-gradient-to-r from-transparent via-primary/45 to-transparent" />
                            <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-6 sm:p-6">
                              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/12 ring-1 ring-primary/20 dark:bg-primary/18 sm:h-14 sm:w-14">
                                <BookOpen className="h-6 w-6 text-primary sm:h-7 sm:w-7" aria-hidden />
                              </div>
                              <div className="min-w-0 flex-1 text-center sm:text-left">
                                <h2
                                  dir="rtl"
                                  lang="ar"
                                  className="font-arabic text-xl font-semibold leading-snug sm:text-2xl md:text-3xl"
                                >
                                  {honorProphetMuhammadFull(currentSurahInfo.arabic)}
                                </h2>
                                <div className="mt-2 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                                  <Badge variant="quran" className="text-xs sm:text-sm">
                                    {honorProphetMuhammadFull(currentSurahInfo.transliteration)}
                                  </Badge>
                                  <span className="text-xs text-muted-foreground sm:text-sm">
                                    {currentSurahInfo.ayahCount} ayahs
                                  </span>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        </motion.div>
                      )}

                      {ayahs.length > 0 && (
                        <div className="mb-3 space-y-3 sm:mb-5 sm:space-y-4 md:mb-6">
                          <FilterInput
                            placeholder="Filter: ayah number, range (1-5), or keyword…"
                            value={ayahFilter}
                            onChange={setAyahFilter}
                            className="w-full"
                            inputClassName={cn(
                              "h-10 text-sm sm:h-11 sm:text-base",
                              "border-primary/15 dark:border-white/12",
                              "bg-background/90 dark:bg-secondary",
                              "placeholder:text-muted-foreground/90"
                            )}
                          />
                          <div className="rounded-xl border border-border/60 bg-muted/20 p-2.5 dark:border-white/10 dark:bg-muted/10 sm:p-4">
                            <LearningModeToggle />
                          </div>
                        </div>
                      )}

                      {ayahs.length > 0 && <SurahPlayerBar />}

                      <div className="w-full space-y-4 pb-8 sm:space-y-5 sm:pb-10 md:space-y-6">
                        {filteredAyahs.length === 0 ? (
                          <p className="rounded-xl border border-dashed border-border/80 px-4 py-10 text-center text-muted-foreground">
                            No ayahs match &quot;{ayahFilter}&quot;.
                          </p>
                        ) : (
                          filteredAyahs.map((ayah, i) => {
                            const ayahNum = getAyahNumber(ayah.ayahNumber);
                            return (
                            <motion.div
                              key={`${ayahNum}-${i}`}
                              id={`ayah-card-${i}`}
                              data-ayah-row={ayahNum}
                              className="scroll-mt-28 sm:scroll-mt-32"
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{
                                duration: 0.2,
                                delay: Math.min(i * 0.02, 0.3),
                              }}
                            >
                              <AyahCard
                                ayahNumber={ayah.ayahNumber}
                                arabic={ayah.arabic}
                                urduTranslation={ayah.urduTranslation}
                                englishTranslation={ayah.englishTranslation}
                                surah={id}
                                ayahIndex={i}
                                totalAyahs={filteredAyahs.length}
                                deepLinkHighlight={
                                  targetAyahFromUrl != null && ayahNum === targetAyahFromUrl
                                }
                              />
                            </motion.div>
                            );
                          })
                        )}
                      </div>
                    </>
                  </SurahPlaybackProvider>
                </LearningModeProvider>
              )}
            </div>
          </div>
        </main>
      </div>
    </ReciterProvider>
  );
}
