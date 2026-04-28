"use client";

import { useEffect, useState, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { FilterInput } from "@/components/filters/FilterInput";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BookOpen, Link2, List } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { getRevelationType } from "@/lib/data/surah-revelation";
import { CrossReferencePanel } from "@/components/research/CrossReferencePanel";
import { ResearchNotes } from "@/components/research/ResearchNotes";
import { useTranslationLanguage } from "@/contexts/TranslationContext";
import { cn } from "@/lib/utils";

interface SurahInfo {
  number: number;
  arabic: string;
  transliteration: string;
  ayahCount: number;
}

interface AyahEntry {
  ayahNumber: number | string;
  arabic: string;
  urduTranslation: string;
  englishTranslation?: string;
}

/** Align with ayah cards: thin border + ring — avoid border-2 + solid primary (too loud on dark UI). */
function surahListItemClass(selected: boolean) {
  return cn(
    "w-full text-left rounded-lg px-3 py-2 text-sm transition-all duration-200 flex items-center gap-2 border",
    selected
      ? "border-primary/35 bg-primary/8 font-medium text-primary shadow-sm ring-2 ring-primary/20"
      : "border-transparent hover:bg-muted hover:border-border/60"
  );
}

function SurahListButton({
  s,
  selected,
  onSelect,
}: {
  s: SurahInfo;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      data-surah-row={s.number}
      aria-current={selected ? true : undefined}
      onClick={onSelect}
      className={surahListItemClass(selected)}
    >
      <span className={cn("font-arabic", selected && "text-primary")}>{s.arabic}</span>
      <span
        className={cn(
          "truncate",
          selected ? "text-primary" : "text-muted-foreground"
        )}
      >
        {s.number}. {s.transliteration}
      </span>
      <span
        className={cn(
          "ml-auto text-xs",
          selected ? "text-primary/80" : "text-muted-foreground"
        )}
      >
        {s.ayahCount}
      </span>
    </button>
  );
}

export function QuranExplorer() {
  const searchParams = useSearchParams();
  const { language } = useTranslationLanguage();
  const [surahs, setSurahs] = useState<SurahInfo[]>([]);
  const [ayahs, setAyahs] = useState<AyahEntry[]>([]);
  const [loadingSurahs, setLoadingSurahs] = useState(true);
  const [loadingSurah, setLoadingSurah] = useState(false);
  const [selectedSurah, setSelectedSurah] = useState<number>(1);
  const [selectedAyah, setSelectedAyah] = useState<number | null>(null);
  const [surahFilter, setSurahFilter] = useState("");
  const [revelationFilter, setRevelationFilter] = useState<"all" | "makki" | "madani">("all");
  const [surahSheetOpen, setSurahSheetOpen] = useState(false);
  const [researchToolsOpen, setResearchToolsOpen] = useState(false);

  const initialSurah = searchParams.get("surah");
  const initialAyah = searchParams.get("ayah");

  useEffect(() => {
    if (initialSurah) {
      const s = parseInt(initialSurah, 10);
      if (Number.isFinite(s) && s >= 1 && s <= 114) setSelectedSurah(s);
    }
    if (initialAyah != null && initialAyah !== "") {
      const a = parseInt(initialAyah, 10);
      setSelectedAyah(Number.isFinite(a) && a >= 1 ? a : null);
    }
  }, [initialSurah, initialAyah]);

  /** Deep links (Connections panel, shared URLs): scroll the target ayah into view after verses load. */
  useEffect(() => {
    if (selectedAyah == null || loadingSurah) return;
    const n = selectedAyah;
    const present = ayahs.some((a) => {
      const num = typeof a.ayahNumber === "number" ? a.ayahNumber : parseInt(String(a.ayahNumber), 10);
      return Number.isFinite(num) && num === n;
    });
    if (!present) return;

    let cancelled = false;
    const id = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (cancelled) return;
        const el = document.querySelector<HTMLElement>(`[data-ayah-row="${n}"]`);
        el?.scrollIntoView({ block: "center", behavior: "smooth" });
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(id);
    };
  }, [selectedAyah, loadingSurah, ayahs, selectedSurah]);

  /** Scroll the visible surah list (desktop or open sheet) so the active row stays in view. */
  useEffect(() => {
    const nodes = document.querySelectorAll(`[data-surah-row="${selectedSurah}"]`);
    for (const node of Array.from(nodes)) {
      const el = node as HTMLElement;
      const { width, height } = el.getBoundingClientRect();
      if (width > 0 && height > 0) {
        el.scrollIntoView({ block: "nearest", behavior: "smooth" });
        break;
      }
    }
  }, [selectedSurah]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/quran/surahs")
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status));
        return res.json();
      })
      .then((data: { surahs?: SurahInfo[] }) => {
        if (!cancelled && data?.surahs) setSurahs(data.surahs);
      })
      .catch(() => {
        if (!cancelled) setSurahs([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingSurahs(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (selectedSurah < 1 || selectedSurah > 114) return;
    let cancelled = false;
    setLoadingSurah(true);
    fetch(`/api/quran/surahs/${selectedSurah}`)
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status));
        return res.json();
      })
      .then((data: { ayahs?: AyahEntry[] }) => {
        if (!cancelled && data?.ayahs) setAyahs(data.ayahs);
      })
      .catch(() => {
        if (!cancelled) setAyahs([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingSurah(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedSurah]);

  const filteredSurahs = useMemo(() => {
    let list = surahs;
    if (surahFilter.trim()) {
      const q = surahFilter.toLowerCase();
      list = list.filter(
        (s) =>
          s.transliteration.toLowerCase().includes(q) ||
          s.arabic.includes(q) ||
          String(s.number).includes(q)
      );
    }
    if (revelationFilter !== "all") {
      list = list.filter((s) => getRevelationType(s.number) === revelationFilter);
    }
    return list;
  }, [surahs, surahFilter, revelationFilter]);

  const currentSurahInfo = surahs.find((s) => s.number === selectedSurah);

  const surahListContent = (
    <div className="p-2 space-y-0.5 max-h-[70vh] overflow-y-auto">
      {loadingSurahs ? (
        Array.from({ length: 10 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))
      ) : (
        filteredSurahs.map((s) => (
          <SurahListButton
            key={s.number}
            s={s}
            selected={selectedSurah === s.number}
            onSelect={() => {
              setSelectedSurah(s.number);
              setSelectedAyah(null);
              setSurahSheetOpen(false);
            }}
          />
        ))
      )}
    </div>
  );

  const showConnectionsRail = selectedAyah !== null;

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden px-2 pb-2 pt-1 sm:p-4 sm:pt-2">
      {/* Mobile: Surah selector sheet */}
      <div className="shrink-0 pb-2 lg:hidden">
        <Sheet open={surahSheetOpen} onOpenChange={setSurahSheetOpen}>
          <SheetTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="h-11 min-h-[44px] w-full gap-2 rounded-lg text-sm font-medium touch-manipulation"
            >
              <List className="h-4 w-4 shrink-0" aria-hidden />
              <span className="truncate">
                {currentSurahInfo ? `${currentSurahInfo.transliteration} (${currentSurahInfo.ayahCount})` : "Select Surah"}
              </span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[300px] sm:w-[340px] p-0">
            <SheetTitle className="sr-only">Select Surah</SheetTitle>
            <div className="p-3 border-b space-y-2">
              <FilterInput
                placeholder="Search surah..."
                value={surahFilter}
                onChange={setSurahFilter}
                className="h-8 text-sm"
              />
              <div className="flex gap-1">
                {(["all", "makki", "madani"] as const).map((f) => (
                  <Button
                    key={f}
                    variant={revelationFilter === f ? "default" : "ghost"}
                    size="sm"
                    className="text-xs h-7"
                    onClick={() => setRevelationFilter(f)}
                  >
                    {f === "all" ? "All" : f === "makki" ? "Makki" : "Madani"}
                  </Button>
                ))}
              </div>
            </div>
            {surahListContent}
          </SheetContent>
        </Sheet>
      </div>

      {/* Mobile: one scroll — no flex-grow gap between reader and tools. Desktop: row + column scrolls. */}
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-y-contain [-webkit-overflow-scrolling:touch] touch-pan-y sm:gap-4 lg:flex-row lg:items-stretch lg:gap-4 lg:overflow-hidden">
      {/* Left Panel - Surah browser (desktop) */}
      <aside className="hidden min-h-0 w-56 shrink-0 flex-col overflow-hidden rounded-lg border bg-muted/20 dark:border-white/10 lg:flex xl:w-64">
        <div className="shrink-0 space-y-2 border-b p-3">
          <FilterInput
            placeholder="Search surah..."
            value={surahFilter}
            onChange={setSurahFilter}
            className="h-8 text-sm"
          />
          <div className="flex gap-1">
            {(["all", "makki", "madani"] as const).map((f) => (
              <Button
                key={f}
                variant={revelationFilter === f ? "default" : "ghost"}
                size="sm"
                className="h-7 text-xs"
                onClick={() => setRevelationFilter(f)}
              >
                {f === "all" ? "All" : f === "makki" ? "Makki" : "Madani"}
              </Button>
            ))}
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-y-contain [-webkit-overflow-scrolling:touch]">
          <div className="space-y-0.5 p-2">
            {loadingSurahs ? (
              Array.from({ length: 10 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))
            ) : (
              filteredSurahs.map((s) => (
                <SurahListButton
                  key={s.number}
                  s={s}
                  selected={selectedSurah === s.number}
                  onSelect={() => {
                    setSelectedSurah(s.number);
                    setSelectedAyah(null);
                  }}
                />
              ))
            )}
          </div>
        </div>
      </aside>

      <main className="flex min-w-0 flex-none flex-col overflow-x-hidden py-1 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-y-contain">
        <div className="min-w-0">
          {currentSurahInfo && (
            <Card className="mb-3 overflow-hidden border-primary/20 sm:mb-4 dark:border-primary/30">
              <div className="h-1 w-full bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
              <CardContent className="px-3 py-4 sm:px-6 sm:py-5">
                <div className="flex w-full min-w-0 flex-col items-center text-center">
                  <div
                    className="mb-3 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 sm:h-12 sm:w-12"
                    aria-hidden
                  >
                    <BookOpen className="h-5 w-5 text-primary sm:h-6 sm:w-6" />
                  </div>
                  <h2
                    dir="rtl"
                    lang="ar"
                    className="font-arabic w-full max-w-2xl text-balance text-xl font-semibold leading-snug sm:text-2xl"
                  >
                    {currentSurahInfo.arabic}
                  </h2>
                  <div className="mt-3 flex w-full max-w-xl flex-wrap items-center justify-center gap-x-2 gap-y-1.5 sm:mt-3.5 sm:gap-2">
                    <Badge variant="quran" className="shrink-0">
                      {currentSurahInfo.transliteration}
                    </Badge>
                    <Badge variant="outline" className="shrink-0 text-xs">
                      {getRevelationType(currentSurahInfo.number) === "makki" ? "Makki" : "Madani"}
                    </Badge>
                    <span className="shrink-0 text-sm text-muted-foreground">
                      {currentSurahInfo.ayahCount} Ayahs
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {loadingSurah ? (
            <div className="space-y-4">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : (
            <div className="max-lg:pb-24 space-y-4 pb-[max(1rem,calc(env(safe-area-inset-bottom)+0.5rem))]">
              {ayahs.map((a) => {
                const ayahNum = typeof a.ayahNumber === "number" ? a.ayahNumber : parseInt(String(a.ayahNumber), 10);
                const isSelected = selectedAyah === ayahNum;
                return (
                  <Card
                    key={ayahNum}
                    data-ayah-row={ayahNum}
                    className={cn(
                      "scroll-mt-28 cursor-pointer transition-colors sm:scroll-mt-32",
                      isSelected ? "border-primary ring-2 ring-primary/20" : "hover:border-primary/30"
                    )}
                    onClick={() => setSelectedAyah(ayahNum)}
                  >
                    <CardContent className="space-y-3 p-3 sm:p-4">
                      <div className="flex items-start gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary ring-1 ring-primary/20">
                          {ayahNum}
                        </span>
                        <div className="min-w-0 flex-1 space-y-3 overflow-hidden">
                          <div
                            dir="rtl"
                            lang="ar"
                            className="font-arabic arabic-readable text-[var(--arabic)] break-words text-xl sm:text-2xl"
                          >
                            {a.arabic}
                          </div>
                          <div
                            dir={language === "urdu" ? "rtl" : "ltr"}
                            lang={language === "urdu" ? "ur" : "en"}
                            className={cn(
                              "translation-readable text-sm text-muted-foreground sm:text-base break-words",
                              language === "english" && a.englishTranslation && "italic"
                            )}
                          >
                            {language === "urdu" ? a.urduTranslation : (a.englishTranslation ?? a.urduTranslation)}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* Desktop: side rail only */}
      <aside
        className={cn(
          "hidden min-h-0 shrink-0 flex-col gap-3 overflow-y-auto overscroll-y-contain self-stretch border-l bg-transparent pt-0 pl-3 lg:flex",
          showConnectionsRail ? "w-72 xl:w-80" : "w-64 xl:w-72"
        )}
      >
        <CrossReferencePanel
          type="ayah"
          surah={selectedSurah}
          ayah={selectedAyah}
          surahName={currentSurahInfo?.transliteration}
        />
        <ResearchNotes type="ayah" surah={selectedSurah} ayah={selectedAyah} />
      </aside>

      {/* Mobile: open Connections + Notes in a sheet — not inline on the page */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
        <Button
          type="button"
          size="lg"
          className="pointer-events-auto h-12 max-w-[min(100%,20rem)] gap-2 rounded-full px-6 shadow-lg"
          onClick={() => setResearchToolsOpen(true)}
        >
          <Link2 className="h-4 w-4 shrink-0" aria-hidden />
          <span className="truncate">Connections & notes</span>
        </Button>
      </div>
      <Sheet open={researchToolsOpen} onOpenChange={setResearchToolsOpen}>
        <SheetContent
          side="bottom"
          className="flex h-[85dvh] max-h-[85dvh] flex-col gap-0 overflow-hidden rounded-t-2xl p-0 lg:hidden"
        >
          <SheetTitle className="sr-only">Connections and research notes</SheetTitle>
          <div className="border-b border-border/60 px-4 py-3 text-center text-sm font-semibold text-muted-foreground">
            Links & notes for this surah
          </div>
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overflow-x-hidden overscroll-y-contain px-3 py-3 [-webkit-overflow-scrolling:touch] sm:px-4">
            <CrossReferencePanel
              type="ayah"
              surah={selectedSurah}
              ayah={selectedAyah}
              surahName={currentSurahInfo?.transliteration}
            />
            <ResearchNotes type="ayah" surah={selectedSurah} ayah={selectedAyah} />
          </div>
        </SheetContent>
      </Sheet>
      </div>
    </div>
  );
}
