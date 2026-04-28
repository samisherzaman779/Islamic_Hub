"use client";

import { Suspense, useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowLeftRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/cards/EmptyState";
import { Container } from "@/components/layout/Container";
import { QuranPageView } from "@/components/quran/QuranPageView";
import { QuranPageNavigator } from "@/components/quran/QuranPageNavigator";
import { ReciterProvider } from "@/contexts/ReciterContext";
import { PagePlaybackProvider } from "@/contexts/PagePlaybackContext";
import { PagePlayerBar } from "@/components/audio/PagePlayerBar";
import { motion } from "framer-motion";

interface SurahInfo {
  number: number;
  arabic: string;
  transliteration: string;
}

interface PageResponse {
  page: number;
  ayahs: Array<{
    surah: number;
    ayah: number;
    arabic: string;
    urduTranslation: string;
    englishTranslation?: string;
  }>;
  juz: number | null;
  surah: { number: number; arabic: string; transliteration: string } | null;
}

function FullQuranContent() {
  const searchParams = useSearchParams();
  const initialPage = Math.min(
    604,
    Math.max(1, parseInt(searchParams.get("page") ?? "1", 10) || 1)
  );

  const [page, setPage] = useState(initialPage);
  const [data, setData] = useState<PageResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [surahs, setSurahs] = useState<SurahInfo[]>([]);
  const [surahToPage, setSurahToPage] = useState<Record<number, number>>({});
  const [juzStartPages, setJuzStartPages] = useState<number[]>([]);
  const touchStartX = useRef<number>(0);

  const isAdvancingRef = useRef(false);

  const fetchPage = useCallback(async (p: number) => {
    const silent = isAdvancingRef.current;
    if (!silent) {
      setLoading(true);
      setError(null);
    }
    try {
      const res = await fetch(`/api/quran/pages/${p}`);
      if (!res.ok) throw new Error("Failed to load page");
      const json = (await res.json()) as PageResponse;
      setData(json);
      if (typeof window !== "undefined") {
        const url = new URL(window.location.href);
        url.searchParams.set("page", String(p));
        window.history.replaceState({}, "", url.toString());
      }
    } catch (err) {
      if (!silent) {
        setError(err instanceof Error ? err.message : "Failed to load");
        setData(null);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPage(page);
  }, [page, fetchPage]);

  const advanceToNextPage = useCallback(() => {
    if (page >= 604) return;
    isAdvancingRef.current = true;
    setPage((prev) => prev + 1);
  }, [page]);

  useEffect(() => {
    const p = Math.min(
      604,
      Math.max(1, parseInt(searchParams.get("page") ?? "1", 10) || 1)
    );
    setPage(p);
  }, [searchParams]);

  useEffect(() => {
    contentScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, [page]);

  useEffect(() => {
    fetch("/api/quran/surahs")
      .then((r) => r.json())
      .then((d) => {
        if (d.surahs) setSurahs(d.surahs);
      });
    fetch("/api/quran/pages/surah-map")
      .then((r) => r.json())
      .then((d) => setSurahToPage(d));
    fetch("/api/quran/pages/juz-starts")
      .then((r) => r.json())
      .then((d) => Array.isArray(d) && setJuzStartPages(d));
  }, []);

  const contentScrollRef = useRef<HTMLDivElement>(null);

  const handlePageChange = useCallback((p: number) => {
    setPage(p);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("page", String(p));
      window.history.replaceState({}, "", url.toString());
    }
  }, []);

  const handlePageComplete = useCallback(() => {
    if (page >= 604) return;
    advanceToNextPage();
  }, [page, advanceToNextPage]);

  const handleJumpToSurah = useCallback(
    (surahNum: number) => {
      const p = surahToPage[surahNum];
      if (p != null) handlePageChange(p);
    },
    [surahToPage, handlePageChange]
  );

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]!.clientX;
  }, []);

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      const dx = e.changedTouches[0]!.clientX - touchStartX.current;
      if (Math.abs(dx) > 50) {
        if (dx > 0 && page > 1) handlePageChange(page - 1);
        if (dx < 0 && page < 604) handlePageChange(page + 1);
      }
    },
    [page, handlePageChange]
  );

  return (
    <ReciterProvider>
    <Container
      maxWidth="full"
      className="flex h-[calc(100dvh-6rem)] min-h-[360px] flex-col overflow-hidden py-3 sm:h-[calc(100dvh-8rem)] sm:min-h-[400px] sm:py-5 px-0 sm:px-4 md:px-6 lg:mx-auto lg:max-w-screen-2xl lg:px-8"
    >
      {/* Top bar */}
      <div className="shrink-0 px-3 pb-3 sm:px-0 sm:pb-4">
        <div className="flex flex-col gap-3 rounded-2xl border border-primary/15 bg-gradient-to-br from-primary/[0.06] via-transparent to-transparent px-3 py-3 dark:border-white/10 dark:from-primary/[0.09] sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <Link href="/quran">
              <Button
                variant="outline"
                size="sm"
                className="h-9 shrink-0 gap-2 border-primary/25 bg-background/80 dark:bg-secondary/80"
              >
                <ArrowLeft className="h-4 w-4" />
                <span className="hidden sm:inline">Back</span>
              </Button>
            </Link>
            <div className="min-w-0 border-l border-border/60 pl-3 dark:border-white/10 sm:pl-4">
              <h1 className="text-balance text-xl font-bold tracking-tight sm:text-2xl">Full Quran</h1>
              <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
                Mushaf view · 604 pages · 30 ajzāʾ
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Scrollable content */}
      <div
        ref={contentScrollRef}
        className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-0"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className="mx-auto w-full max-w-full space-y-4 sm:space-y-6 pb-4 sm:pb-6 sm:max-w-3xl md:max-w-4xl lg:max-w-5xl xl:max-w-6xl">
          {loading ? (
            <div className="space-y-6">
              <Skeleton className="h-[520px] w-full rounded-xl" />
              <Skeleton className="h-48 w-full rounded-xl" />
            </div>
          ) : error ? (
            <EmptyState
              title="Failed to load"
              description={error}
              actionLabel="Back to Quran"
              actionHref="/quran"
            />
          ) : data && data.ayahs.length > 0 ? (
            <PagePlaybackProvider
              page={data.page}
              totalAyahs={data.ayahs.length}
              onPageComplete={handlePageComplete}
              isAdvancingRef={isAdvancingRef}
            >
              <PagePlayerBar currentPage={data.page} />
              <QuranPageView
                page={data.page}
                ayahs={data.ayahs}
                surah={data.surah}
                juz={data.juz}
                className="mb-6"
              />
              <QuranPageNavigator
                page={page}
                totalPages={604}
                onPageChange={handlePageChange}
                onJumpToSurah={handleJumpToSurah}
                surahs={surahs}
                juzStartPages={
                  juzStartPages.length === 30 ? juzStartPages : []
                }
              />
            </PagePlaybackProvider>
          ) : (
            <EmptyState
              title="No data"
              description="Run npm run ingest:quran-cloud and npm run preprocess to load Quran data."
              actionLabel="Back to Quran"
              actionHref="/quran"
            />
          )}
        </div>
      </div>

      {/* Navigation hint */}
      <div className="flex shrink-0 items-center justify-center gap-2 border-t border-border/50 bg-muted/20 px-3 py-2.5 text-xs text-muted-foreground dark:border-white/10 sm:px-2 sm:py-3 sm:text-sm">
        <ArrowLeftRight className="h-3.5 w-3.5 shrink-0 opacity-80 sm:h-4 sm:w-4" aria-hidden />
        <span className="text-center">Swipe sideways or use ← → keys to change page</span>
      </div>
    </Container>
    </ReciterProvider>
  );
}

export default function FullQuranPage() {
  return (
    <Suspense
      fallback={
        <Container maxWidth="full" className="px-0 py-8 sm:px-4 md:px-6 lg:mx-auto lg:max-w-screen-2xl lg:px-8">
          <div className="mx-auto w-full max-w-full space-y-6 sm:max-w-3xl md:max-w-4xl lg:max-w-5xl xl:max-w-6xl">
            <div className="h-10 w-48 animate-pulse rounded-lg bg-muted" />
            <div className="h-[520px] animate-pulse rounded-xl bg-muted" />
            <div className="h-48 animate-pulse rounded-xl bg-muted" />
          </div>
        </Container>
      }
    >
      <FullQuranContent />
    </Suspense>
  );
}
