"use client";

import { useEffect, useState, useMemo, useCallback, useRef } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, ChevronRight, Library } from "lucide-react";
import { HadithCard } from "@/components/cards/HadithCard";
import { EmptyState } from "@/components/cards/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FilterInput } from "@/components/filters/FilterInput";
import { Container } from "@/components/layout/Container";
import { matchesText } from "@/lib/filters/text-filter";
import { motion } from "framer-motion";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

interface Collection {
  id: string;
  name: string;
  count: number;
  sect?: "sunni" | "jafri";
}

interface HadithEntry {
  reference: string;
  arabic: string;
  urduTranslation: string;
  englishTranslation?: string;
  collection?: string;
  sect?: "sunni" | "jafri";
  grade?: string;
  chapter?: string;
  narrator?: string;
  topic?: string;
  keywords?: string[];
}

export default function FullHadithPage() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [hadithsByCollection, setHadithsByCollection] = useState<
    Map<string, HadithEntry[]>
  >(new Map());
  const [loading, setLoading] = useState(true);
  const [loadingHadiths, setLoadingHadiths] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [jumpCollection, setJumpCollection] = useState<string | null>(null);
  const [filterQuery, setFilterQuery] = useState("");
  const [selectedJump, setSelectedJump] = useState<string>("__none__");
  const [sectTab, setSectTab] = useState<"all" | "sunni" | "jafri">("all");
  const [truncated, setTruncated] = useState(false);
  const [capPerCollection, setCapPerCollection] = useState<number | null>(null);

  const filteredCollections = useMemo(
    () =>
      filterQuery.trim()
        ? collections.filter(
            (c) =>
              matchesText(c.name, filterQuery) || matchesText(c.id, filterQuery)
          )
        : collections,
    [collections, filterQuery]
  );

  const sunniCols = useMemo(
    () => filteredCollections.filter((c) => (c.sect ?? "sunni") === "sunni"),
    [filteredCollections]
  );
  const jafriCols = useMemo(
    () => filteredCollections.filter((c) => c.sect === "jafri"),
    [filteredCollections]
  );

  const fetchData = useCallback(() => {
    setLoading(true);
    setLoadingHadiths(true);
    setError(null);
    const params = new URLSearchParams();
    params.set("capPerCollection", "40");
    if (sectTab !== "all") params.set("sect", sectTab);
    const url = `/api/hadith/full?${params.toString()}`;
    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (data.collections) setCollections(data.collections);
        setTruncated(!!data.truncated);
        setCapPerCollection(
          typeof data.capPerCollection === "number" ? data.capPerCollection : null
        );
        if (data.hadithsByCollection) {
          const map = new Map<string, HadithEntry[]>();
          for (const [id, hadiths] of Object.entries(data.hadithsByCollection)) {
            if (Array.isArray(hadiths) && hadiths.length > 0) {
              map.set(id, hadiths as HadithEntry[]);
            }
          }
          setHadithsByCollection(map);
        }
      })
      .catch((err) => {
        console.error("[FullHadith] Failed to fetch:", err);
        setError(err instanceof Error ? err.message : "Failed to load hadith data");
      })
      .finally(() => {
        setLoading(false);
        setLoadingHadiths(false);
      });
  }, [sectTab]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const totalHadiths = Array.from(hadithsByCollection.values()).reduce(
    (sum, arr) => sum + arr.length,
    0
  );

  const contentScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (jumpCollection == null) return;
    const el = document.getElementById(`collection-${jumpCollection}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    setJumpCollection(null);
  }, [jumpCollection]);

  const handleJumpToCollection = (collectionId: string) => {
    if (collectionId === "__none__") return;
    setJumpCollection(collectionId);
    setSelectedJump("__none__");
  };

  const handleRetry = () => fetchData();

  return (
    <Container maxWidth="2xl" className="pb-16 pt-6 sm:pb-20 sm:pt-8 lg:pt-10">
      {/* Top bar: back + title + controls */}
      <div className="mb-8 space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between lg:gap-8">
          <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start sm:gap-5">
            <Link href="/hadith">
              <Button
                variant="outline"
                size="sm"
                className="h-10 w-full gap-2 border-primary/20 sm:w-auto"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span>Back to collections</span>
              </Button>
            </Link>
            <div className="min-w-0">
              <h1 className="text-balance text-2xl font-bold tracking-tight sm:text-3xl">
                Full Hadith
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                Preview across every loaded collection — use filters or jump to a book. Open a
                collection for the full paginated list.
              </p>
            </div>
          </div>

          {collections.length > 0 && (
            <div className="flex w-full flex-col gap-3 sm:max-w-xl lg:max-w-md lg:shrink-0 xl:max-w-xl">
              <Tabs
                value={sectTab}
                onValueChange={(v) => setSectTab(v as "all" | "sunni" | "jafri")}
                className="w-full"
              >
                <TabsList
                  className={cn(
                    "grid h-auto w-full grid-cols-3 gap-1 rounded-xl p-1",
                    "bg-muted/80 dark:bg-muted/50"
                  )}
                >
                  <TabsTrigger value="all" className="rounded-lg py-2.5 text-sm">
                    All
                  </TabsTrigger>
                  <TabsTrigger value="sunni" className="rounded-lg py-2.5 text-sm">
                    Sunni
                  </TabsTrigger>
                  <TabsTrigger value="jafri" className="rounded-lg py-2.5 text-sm">
                    Jafari
                  </TabsTrigger>
                </TabsList>
              </Tabs>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <FilterInput
                  placeholder="Filter collections by name…"
                  value={filterQuery}
                  onChange={setFilterQuery}
                  className="min-w-0 flex-1"
                  inputClassName={cn(
                    "h-11 text-base",
                    "border-primary/15 dark:border-white/12",
                    "bg-background/90 dark:bg-secondary",
                    "placeholder:text-muted-foreground/90"
                  )}
                />
                <Select
                  value={selectedJump}
                  onValueChange={(v) => {
                    if (v !== "__none__") handleJumpToCollection(v);
                    setSelectedJump("__none__");
                  }}
                >
                  <SelectTrigger
                    className={cn(
                      "h-11 w-full border-primary/20 bg-background sm:min-w-[12rem] sm:max-w-[14rem] dark:bg-secondary/50"
                    )}
                  >
                    <SelectValue placeholder="Jump to collection" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__" className="text-muted-foreground">
                      Jump to collection
                    </SelectItem>
                    {filteredCollections.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        </div>

        {/* Preview notice + stats — single band */}
        {!loading && !loadingHadiths && totalHadiths > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className={cn(
              "rounded-xl border border-border/60 bg-muted/25 px-4 py-4 dark:border-white/10 sm:px-5",
              truncated && "border-amber-500/30 bg-amber-500/[0.06]"
            )}
          >
            {truncated && (
              <p className="mb-3 text-sm leading-relaxed text-amber-950 dark:text-amber-100/95">
                <span className="font-medium">Preview:</span> up to {capPerCollection ?? 40}{" "}
                hadiths per collection load here for performance. Open a collection page for the
                full list.
              </p>
            )}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
              <div className="flex items-center gap-2">
                <Library className="h-4 w-4 text-primary" aria-hidden />
                <span className="font-semibold tabular-nums text-foreground">
                  {totalHadiths.toLocaleString()}
                </span>
                <span className="text-muted-foreground">hadiths shown</span>
              </div>
              <span className="hidden text-muted-foreground/50 sm:inline" aria-hidden>
                ·
              </span>
              <div className="text-muted-foreground">
                <span className="font-medium tabular-nums text-foreground">
                  {filteredCollections.length}
                </span>{" "}
                collections
              </div>
            </div>
          </motion.div>
        )}
      </div>

      <div ref={contentScrollRef}>
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="space-y-10 sm:space-y-14"
        >
          {error ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-muted-foreground/25 bg-muted/30 px-8 py-16 text-center">
              <h3 className="text-lg font-semibold">Failed to load</h3>
              <p className="mt-2 max-w-sm text-sm text-muted-foreground">{error}</p>
              <Button variant="outline" className="mt-6" onClick={handleRetry}>
                Try again
              </Button>
            </div>
          ) : loading || loadingHadiths ? (
            <div className="space-y-10">
              {[1, 2].map((i) => (
                <div key={i} className="space-y-5">
                  <Skeleton className="h-14 w-full max-w-xl rounded-xl" />
                  <div className="mx-auto w-full max-w-4xl space-y-5">
                    {[1, 2, 3].map((j) => (
                      <Card key={j} className="overflow-hidden">
                        <CardContent className="space-y-4 p-6">
                          <Skeleton className="h-8 w-3/4 max-w-xs" />
                          <Skeleton className="h-32 w-full" />
                          <Skeleton className="h-20 w-full" />
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : totalHadiths === 0 ? (
            <EmptyState
              title="No data"
              description="Run npm run preprocess to load Hadith data."
              actionLabel="Back to Hadith"
              actionHref="/hadith"
            />
          ) : (
            <div className="space-y-14 sm:space-y-16">
              {(sectTab === "all"
                ? [
                    { label: "Sunni collections" as const, cols: sunniCols },
                    { label: "Jafari collections" as const, cols: jafriCols },
                  ]
                : [{ label: null, cols: filteredCollections }]
              ).map((group, gi) =>
                group.cols.length === 0 ? null : (
                  <div key={group.label ?? "single"} className="space-y-10">
                    {group.label && (
                      <h3 className="text-lg font-semibold tracking-tight text-foreground/95 sm:text-xl">
                        {group.label}
                      </h3>
                    )}
                    {group.cols.map((c, sectionIndex) => {
                      const hadiths = hadithsByCollection.get(c.id) ?? [];
                      if (hadiths.length === 0) return null;
                      const idx = gi * 50 + sectionIndex;

                      return (
                        <motion.section
                          key={c.id}
                          id={`collection-${c.id}`}
                          initial={{ opacity: 0, y: 16 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.35,
                            delay: Math.min(idx * 0.04, 0.35),
                          }}
                          className="scroll-mt-24"
                        >
                          <Card className="mb-6 overflow-hidden border-primary/20 shadow-sm dark:border-primary/30">
                            <div className="h-1 w-full bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
                            <CardHeader className="flex flex-col gap-4 pb-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                              <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/12 ring-1 ring-primary/20 dark:bg-primary/18">
                                  <BookOpen className="h-5 w-5 text-primary" aria-hidden />
                                </div>
                                <div className="min-w-0">
                                  <h2 className="text-lg font-semibold tracking-tight sm:text-xl">
                                    {c.name}
                                  </h2>
                                  <p className="mt-0.5 text-sm text-muted-foreground">
                                    {hadiths.length.toLocaleString()} hadiths in this preview
                                  </p>
                                </div>
                              </div>
                              <Button variant="default" size="sm" className="shrink-0 gap-2" asChild>
                                <Link href={`/hadith/collection/${c.id}`}>
                                  Read full collection
                                  <ChevronRight className="h-4 w-4" aria-hidden />
                                </Link>
                              </Button>
                            </CardHeader>
                          </Card>

                          {/* Single reading column — wide cards, no cramped 3-col grid */}
                          <div className="mx-auto w-full max-w-4xl space-y-5 sm:space-y-6">
                            {hadiths.map((h, i) => (
                              <motion.div
                                key={`${c.id}-${i}-${h.reference}`}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                  duration: 0.25,
                                  delay: Math.min(idx * 0.04 + i * 0.015, 0.45),
                                }}
                              >
                                <HadithCard
                                  variant="compact"
                                  reference={h.reference}
                                  arabic={h.arabic}
                                  urduTranslation={h.urduTranslation}
                                  englishTranslation={h.englishTranslation}
                                  collection={h.collection ?? c.name}
                                  collectionId={c.id}
                                  sect={h.sect ?? c.sect ?? "sunni"}
                                  grade={h.grade ?? "Unknown"}
                                  chapter={h.chapter}
                                  narrator={h.narrator}
                                  topic={h.topic}
                                  keywords={h.keywords}
                                />
                              </motion.div>
                            ))}
                          </div>
                        </motion.section>
                      );
                    })}
                  </div>
                )
              )}
            </div>
          )}
        </motion.div>
      </div>
    </Container>
  );
}
