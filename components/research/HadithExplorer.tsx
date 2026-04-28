"use client";

import { useEffect, useState } from "react";
import { FilterInput } from "@/components/filters/FilterInput";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollText, Link2, List } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { CrossReferencePanel } from "./CrossReferencePanel";
import { ResearchNotes } from "./ResearchNotes";
import { HadithVoicePlayer } from "@/components/audio/HadithVoicePlayer";
import { useTranslationLanguage } from "@/contexts/TranslationContext";
import { cn } from "@/lib/utils";
import { isUrduTextDuplicateOfArabic } from "@/lib/hadith/translation-sanitize";

interface Collection {
  id: string;
  name: string;
  count: number;
  /** Omitted in older API responses — treat as Sunni. */
  sect?: "sunni" | "jafri";
}

function partitionCollectionsBySect(cols: Collection[]): {
  sunni: Collection[];
  jafri: Collection[];
} {
  const sunni: Collection[] = [];
  const jafri: Collection[] = [];
  for (const c of cols) {
    if (c.sect === "jafri") jafri.push(c);
    else sunni.push(c);
  }
  const sortByName = (a: Collection, b: Collection) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
  sunni.sort(sortByName);
  jafri.sort(sortByName);
  return { sunni, jafri };
}

/** Sunni block: amber border + warm tint. Jafari block: emerald border + cool tint (matches Jafari badge styling elsewhere). */
const COLLECTION_SUNNI_SECTION =
  "rounded-lg border-2 border-amber-500/55 bg-amber-500/[0.07] p-1.5 shadow-sm dark:border-amber-400/45 dark:bg-amber-950/35";
const COLLECTION_SUNNI_TITLE =
  "mb-1.5 rounded-md bg-amber-500/30 px-2.5 py-1.5 text-center text-[10px] font-bold uppercase tracking-wider text-amber-950 shadow-sm ring-1 ring-amber-600/25 dark:bg-amber-500/25 dark:text-amber-50 dark:ring-amber-400/30";

const COLLECTION_JAFRI_SECTION =
  "rounded-lg border-2 border-emerald-600/50 bg-emerald-600/[0.07] p-1.5 shadow-sm dark:border-emerald-500/45 dark:bg-emerald-950/35";
const COLLECTION_JAFRI_TITLE =
  "mb-1.5 rounded-md bg-emerald-600/30 px-2.5 py-1.5 text-center text-[10px] font-bold uppercase tracking-wider text-emerald-950 shadow-sm ring-1 ring-emerald-600/25 dark:bg-emerald-600/25 dark:text-emerald-50 dark:ring-emerald-400/30";

interface HadithEntry {
  reference: string;
  arabic: string;
  urduTranslation: string;
  englishTranslation?: string;
  collection?: string;
}

export function HadithExplorer() {
  const { language } = useTranslationLanguage();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [hadiths, setHadiths] = useState<HadithEntry[]>([]);
  const [loadingCollections, setLoadingCollections] = useState(true);
  const [loadingHadiths, setLoadingHadiths] = useState(false);
  const [selectedCollection, setSelectedCollection] = useState<string | null>(null);
  const [selectedHadith, setSelectedHadith] = useState<HadithEntry | null>(null);
  const [filterQuery, setFilterQuery] = useState("");
  const [collectionsSheetOpen, setCollectionsSheetOpen] = useState(false);
  const [researchToolsOpen, setResearchToolsOpen] = useState(false);

  useEffect(() => {
    fetch("/api/hadith/collections")
      .then((res) => res.json())
      .then((data) => {
        if (data.collections) setCollections(data.collections);
      })
      .finally(() => setLoadingCollections(false));
  }, []);

  useEffect(() => {
    if (!selectedCollection) {
      setHadiths([]);
      return;
    }
    setLoadingHadiths(true);
    const url = new URL(`/api/hadith/collections/${encodeURIComponent(selectedCollection)}`, window.location.origin);
    if (filterQuery.trim()) url.searchParams.set("q", filterQuery.trim());
    fetch(url.toString())
      .then((res) => res.json())
      .then((data) => setHadiths(data.hadiths ?? []))
      .finally(() => setLoadingHadiths(false));
  }, [selectedCollection, filterQuery]);

  const showHadithConnections = selectedHadith !== null;
  const { sunni: sunniCollections, jafri: jafriCollections } = partitionCollectionsBySect(collections);

  const collectionButtonClass = (c: Collection, sect: "sunni" | "jafri") => {
    const selected = selectedCollection === c.id;
    const base =
      "w-full rounded-lg border-2 px-3 py-2 text-left text-sm transition-colors";
    if (sect === "sunni") {
      return cn(
        base,
        selected
          ? "border-amber-500 bg-amber-500/25 font-medium text-amber-950 shadow-sm dark:border-amber-400 dark:bg-amber-500/20 dark:text-amber-50"
          : "border-transparent hover:bg-muted/70 dark:hover:bg-muted/50"
      );
    }
    return cn(
      base,
      selected
        ? "border-emerald-500 bg-emerald-600/20 font-medium text-emerald-950 shadow-sm dark:border-emerald-400 dark:bg-emerald-600/25 dark:text-emerald-50"
        : "border-transparent hover:bg-muted/70 dark:hover:bg-muted/50"
    );
  };

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden px-2 pb-2 pt-1 sm:p-4 sm:pt-2">
      {/* Mobile: Collections selector sheet */}
      <div className="shrink-0 pb-2 lg:hidden">
        <Sheet open={collectionsSheetOpen} onOpenChange={setCollectionsSheetOpen}>
          <SheetTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="h-11 min-h-[44px] w-full gap-2 rounded-lg text-sm font-medium touch-manipulation"
            >
              <List className="h-4 w-4 shrink-0" aria-hidden />
              <span className="truncate">
                {selectedCollection
                  ? collections.find((c) => c.id === selectedCollection)?.name ?? "Select Collection"
                  : "Select Collection"}
              </span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[300px] sm:w-[340px] p-0">
            <SheetTitle className="sr-only">Select Hadith Collection</SheetTitle>
            <div className="p-3 border-b">
              <h3 className="font-semibold text-sm mb-2">Collections</h3>
            </div>
            {loadingCollections ? (
              <Skeleton className="h-32 m-3" />
            ) : (
              <div className="p-2 max-h-[70vh] overflow-y-auto space-y-3">
                {sunniCollections.length > 0 && (
                  <div className={cn("space-y-0.5", COLLECTION_SUNNI_SECTION)}>
                    <p className={COLLECTION_SUNNI_TITLE}>Sunni</p>
                    {sunniCollections.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setSelectedCollection(c.id);
                          setSelectedHadith(null);
                          setCollectionsSheetOpen(false);
                        }}
                        className={collectionButtonClass(c, "sunni")}
                      >
                        <span className="block truncate">{c.name}</span>
                        <span className="text-xs text-muted-foreground">{c.count} hadiths</span>
                      </button>
                    ))}
                  </div>
                )}
                {jafriCollections.length > 0 && (
                  <div className={cn("space-y-0.5", COLLECTION_JAFRI_SECTION)}>
                    <p className={COLLECTION_JAFRI_TITLE}>Jafari</p>
                    {jafriCollections.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setSelectedCollection(c.id);
                          setSelectedHadith(null);
                          setCollectionsSheetOpen(false);
                        }}
                        className={collectionButtonClass(c, "jafri")}
                      >
                        <span className="block truncate">{c.name}</span>
                        <span className="text-xs text-muted-foreground">{c.count} hadiths</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </SheetContent>
        </Sheet>
      </div>

      <div className="flex min-h-0 max-lg:pb-24 flex-1 flex-col gap-3 overflow-y-auto overscroll-y-contain [-webkit-overflow-scrolling:touch] touch-pan-y sm:gap-4 lg:flex-row lg:items-stretch lg:gap-4 lg:overflow-hidden lg:pb-0">
      {/* Left - Collections (desktop) */}
      <aside className="hidden min-h-0 w-56 shrink-0 flex-col overflow-hidden rounded-lg border bg-muted/20 dark:border-white/10 lg:flex xl:w-64">
        <div className="shrink-0 border-b p-3">
          <h3 className="mb-2 text-sm font-semibold">Collections</h3>
        </div>
        {loadingCollections ? (
          <Skeleton className="h-32 w-full shrink-0" />
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-y-contain [-webkit-overflow-scrolling:touch] p-2">
            <div className="space-y-3">
              {sunniCollections.length > 0 && (
                <div className={cn("space-y-0.5", COLLECTION_SUNNI_SECTION)}>
                  <p className={COLLECTION_SUNNI_TITLE}>Sunni</p>
                  {sunniCollections.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setSelectedCollection(c.id);
                        setSelectedHadith(null);
                      }}
                      className={collectionButtonClass(c, "sunni")}
                    >
                      <span className="block truncate">{c.name}</span>
                      <span className="text-xs text-muted-foreground">{c.count} hadiths</span>
                    </button>
                  ))}
                </div>
              )}
              {jafriCollections.length > 0 && (
                <div className={cn("space-y-0.5", COLLECTION_JAFRI_SECTION)}>
                  <p className={COLLECTION_JAFRI_TITLE}>Jafari</p>
                  {jafriCollections.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setSelectedCollection(c.id);
                        setSelectedHadith(null);
                      }}
                      className={collectionButtonClass(c, "jafri")}
                    >
                      <span className="block truncate">{c.name}</span>
                      <span className="text-xs text-muted-foreground">{c.count} hadiths</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </aside>

      <main className="flex min-w-0 flex-none flex-col overflow-x-hidden lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-y-contain">
        {selectedCollection && (
          <div className="mb-2 shrink-0 sm:mb-3">
            <FilterInput
              placeholder="Search by keyword or narrator..."
              value={filterQuery}
              onChange={setFilterQuery}
              className="max-w-md"
            />
          </div>
        )}
        <div className="min-w-0 space-y-4 pb-4 lg:pb-[max(1.5rem,calc(env(safe-area-inset-bottom)+0.75rem))]">
          {!selectedCollection ? (
            <p className="rounded-lg border border-dashed border-border/60 bg-muted/20 px-4 py-6 text-center text-sm text-muted-foreground">
              Tap <span className="font-medium text-foreground">Select Collection</span> above, then choose a book to read hadith.
            </p>
          ) : loadingHadiths ? (
            <Skeleton className="h-48 w-full" />
          ) : hadiths.length === 0 ? (
            <p className="text-sm text-muted-foreground">No hadiths in this collection.</p>
          ) : (
            hadiths.map((h, i) => {
              const ur = h.urduTranslation?.trim() ?? "";
              const urNotArabic = isUrduTextDuplicateOfArabic(ur, h.arabic) ? "" : ur;
              const trLine =
                language === "urdu"
                  ? urNotArabic || h.englishTranslation?.trim() || ""
                  : h.englishTranslation?.trim() || urNotArabic;
              return (
              <Card
                key={i}
                className={`cursor-pointer transition-colors border-primary/20 dark:border-primary/30 ${
                  selectedHadith === h ? "border-primary ring-2 ring-primary/20" : "hover:border-primary/30"
                }`}
                onClick={() => setSelectedHadith(h)}
              >
                <div className="h-1 w-full rounded-t-xl bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
                <CardContent className="space-y-4 overflow-hidden p-3 sm:p-4">
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="hadith" className="font-arabic font-medium">
                      {h.collection ?? "حدیث"}
                    </Badge>
                    <span className="text-sm text-muted-foreground">{h.reference}</span>
                  </div>
                  {h.arabic && (
                    <div
                      dir="rtl"
                      lang="ar"
                      className="font-arabic arabic-readable text-[var(--arabic)] break-words text-xl sm:text-2xl"
                    >
                      {h.arabic}
                    </div>
                  )}
                  <div
                    dir={language === "urdu" ? "rtl" : "ltr"}
                    lang={language === "urdu" ? "ur" : "en"}
                    className={cn(
                      "translation-readable text-sm text-muted-foreground sm:text-base break-words",
                      language === "english" && h.englishTranslation && "italic"
                    )}
                  >
                    {trLine}
                  </div>
                  <HadithVoicePlayer
                    arabic={h.arabic}
                    translation={trLine}
                    lang={language === "urdu" ? "ur" : "en"}
                    className="mt-3"
                  />
                </CardContent>
              </Card>
              );
            })
          )}
        </div>
      </main>

      <aside
        className={cn(
          "hidden min-h-0 shrink-0 flex-col gap-3 overflow-y-auto overscroll-y-contain self-stretch border-l bg-transparent pt-0 pl-3 lg:flex",
          showHadithConnections ? "w-80 xl:w-80" : "w-64 2xl:w-72"
        )}
      >
        <CrossReferencePanel
          type="hadith"
          hadithRef={selectedHadith?.reference}
          hadithCollection={
            selectedHadith?.collection ??
            (selectedCollection ? (collections.find((c) => c.id === selectedCollection)?.name ?? null) : null)
          }
        />
        <ResearchNotes type="hadith" hadithRef={selectedHadith?.reference} />
      </aside>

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
            Links & notes for this hadith
          </div>
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overflow-x-hidden overscroll-y-contain px-3 py-3 [-webkit-overflow-scrolling:touch] sm:px-4">
            <CrossReferencePanel
              type="hadith"
              hadithRef={selectedHadith?.reference}
              hadithCollection={
                selectedHadith?.collection ??
                (selectedCollection ? (collections.find((c) => c.id === selectedCollection)?.name ?? null) : null)
              }
            />
            <ResearchNotes type="hadith" hadithRef={selectedHadith?.reference} />
          </div>
        </SheetContent>
      </Sheet>
      </div>
    </div>
  );
}
