"use client";

import { useEffect, useLayoutEffect, useState, useRef, useMemo } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useVirtualizer } from "@tanstack/react-virtual";
import { ArrowLeft, LayoutList, Library } from "lucide-react";
import { HadithCard } from "@/components/cards/HadithCard";
import { EmptyState } from "@/components/cards/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FilterInput } from "@/components/filters/FilterInput";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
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
import { cn } from "@/lib/utils";
import { highlightTermsFromCollectionFilter } from "@/lib/filters/highlight-terms";
import { extractHadithNumberFromReference } from "@/lib/references/hadith-links";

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

type VirtualRow =
  | { kind: "chapter"; title: string }
  | { kind: "hadith"; entry: HadithEntry };

const PAGE_SIZE = 28;
/** First page of exact hadith-number matches: avoid missing the row when many share metadata. */
const NUM_MATCH_PAGE_LIMIT = 120;

function buildCollectionQueryParams(
  filterQuery: string,
  page: number
): URLSearchParams {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("limit", String(PAGE_SIZE));
  if (filterQuery.trim()) {
    const q = filterQuery.trim();
    const rangeMatch = q.match(/^(\d+)\s*-\s*(\d+)$/);
    if (rangeMatch) {
      params.set("numStart", rangeMatch[1]!);
      params.set("numEnd", rangeMatch[2]!);
    } else {
      const exactNum = parseInt(q, 10);
      if (!isNaN(exactNum)) {
        params.set("num", String(exactNum));
        if (page === 1) params.set("limit", String(NUM_MATCH_PAGE_LIMIT));
      } else {
        params.set("q", q);
      }
    }
  }
  return params;
}

function groupHadithRows(hadiths: HadithEntry[]): VirtualRow[] {
  const map = new Map<string, HadithEntry[]>();
  for (const h of hadiths) {
    const key = h.chapter?.trim() || "Uncategorized";
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(h);
  }
  const keys = [...map.keys()].sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: "base" })
  );
  const rows: VirtualRow[] = [];
  for (const k of keys) {
    rows.push({ kind: "chapter", title: k });
    for (const entry of map.get(k)!) {
      rows.push({ kind: "hadith", entry });
    }
  }
  return rows;
}

export default function HadithCollectionPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const id = String(params.id ?? "");
  const [collections, setCollections] = useState<Collection[]>([]);
  const [hadiths, setHadiths] = useState<HadithEntry[]>([]);
  const [chapterList, setChapterList] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingHadiths, setLoadingHadiths] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [filterQuery, setFilterQuery] = useState("");
  const [jumpChapter, setJumpChapter] = useState<string>("__none__");
  const [collectionSheetOpen, setCollectionSheetOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/hadith/collections")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        if (data.collections) setCollections(data.collections);
      })
      .catch(() => {
        if (!cancelled) setCollections([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const numInUrl = searchParams.get("num");
  const numTargetFromUrl = useMemo(() => {
    if (numInUrl == null || numInUrl === "") return null;
    const n = parseInt(numInUrl, 10);
    return Number.isFinite(n) && n >= 1 ? n : null;
  }, [numInUrl]);

  useEffect(() => {
    setFilterQuery(numInUrl ?? "");
  }, [id, numInUrl]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoadingHadiths(true);
    setPage(1);

    const params = buildCollectionQueryParams(filterQuery, 1);
    const path = `/api/hadith/collections/${encodeURIComponent(id)}?${params.toString()}`;

    fetch(path)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        setHadiths(data.hadiths ?? []);
        setChapterList(
          Array.isArray(data.chapters) ? data.chapters : []
        );
        setTotal(typeof data.total === "number" ? data.total : data.hadiths?.length ?? 0);
        setHasMore(!!data.hasMore);
      })
      .catch(() => {
        if (!cancelled) {
          setHadiths([]);
          setChapterList([]);
          setTotal(0);
          setHasMore(false);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingHadiths(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, filterQuery]);

  const handleLoadMore = () => {
    if (!id || loadingMore || !hasMore) return;
    const nextPage = page + 1;
    setLoadingMore(true);
    const params = buildCollectionQueryParams(filterQuery, nextPage);
    fetch(`/api/hadith/collections/${encodeURIComponent(id)}?${params.toString()}`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        const next = data.hadiths ?? [];
        setHadiths((prev) => [...prev, ...next]);
        if (Array.isArray(data.chapters)) setChapterList(data.chapters);
        setPage(nextPage);
        setHasMore(!!data.hasMore);
      })
      .catch(() => {})
      .finally(() => setLoadingMore(false));
  };

  useEffect(() => {
    if (searchParams.get("num")) return;
    scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, [id, filterQuery, searchParams]);

  const currentCollection = collections.find((c) => c.id === id);

  const highlightTerms = useMemo(
    () => highlightTermsFromCollectionFilter(filterQuery),
    [filterQuery]
  );

  const jafariCollections = useMemo(
    () =>
      [...collections]
        .filter((c) => c.sect === "jafri")
        .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" })),
    [collections]
  );

  const sunniCollections = useMemo(
    () =>
      [...collections]
        .filter((c) => c.sect !== "jafri")
        .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" })),
    [collections]
  );

  const virtualRows = useMemo(() => groupHadithRows(hadiths), [hadiths]);

  const virtualizer = useVirtualizer({
    count: virtualRows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: (index: number) =>
      virtualRows[index]?.kind === "chapter" ? 48 : 340,
    overscan: 4,
  });

  useLayoutEffect(() => {
    if (loadingHadiths || numTargetFromUrl == null || virtualRows.length === 0) return;
    const idx = virtualRows.findIndex(
      (r) =>
        r.kind === "hadith" &&
        extractHadithNumberFromReference(r.entry.reference) === numTargetFromUrl
    );
    if (idx < 0) return;
    const run = () => virtualizer.scrollToIndex(idx, { align: "center" });
    requestAnimationFrame(() => requestAnimationFrame(run));
  }, [loadingHadiths, numTargetFromUrl, virtualRows, virtualizer, id]);

  const onJumpChapter = (value: string) => {
    setJumpChapter("__none__");
    if (!value || value === "__none__") return;
    const idx = virtualRows.findIndex(
      (r) => r.kind === "chapter" && r.title === value
    );
    if (idx >= 0) virtualizer.scrollToIndex(idx, { align: "start" });
  };

  const collectionNavLinkClass = (cId: string) =>
    cn(
      "flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm transition-colors",
      "hover:bg-muted",
      id === cId
        ? "border-s-4 border-primary bg-primary/12 font-medium text-primary"
        : "border-s-4 border-transparent text-foreground/85"
    );

  const collectionList = (
    <nav className="space-y-3 p-2" aria-label="Hadith collections">
      {sunniCollections.length > 0 && (
        <section
          className={cn(
            "rounded-xl border p-2 shadow-sm",
            "border-amber-500/35 bg-amber-500/[0.06] dark:border-amber-500/30 dark:bg-amber-950/25"
          )}
          aria-labelledby="sidebar-sunni-heading"
        >
          <div
            id="sidebar-sunni-heading"
            className="mb-2 flex items-center gap-2 border-b border-amber-500/25 px-2 pb-2 dark:border-amber-500/20"
          >
            <span className="h-2 w-2 shrink-0 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.45)]" aria-hidden />
            <p className="text-[11px] font-bold uppercase tracking-widest text-amber-800 dark:text-amber-300">
              Sunni
            </p>
            <span className="ml-auto rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-amber-900 dark:text-amber-200">
              {sunniCollections.length}
            </span>
          </div>
          <div className="space-y-0.5">
            {sunniCollections.map((c) => (
              <Link
                key={c.id}
                href={`/hadith/collection/${c.id}`}
                onClick={() => setCollectionSheetOpen(false)}
                className={collectionNavLinkClass(c.id)}
              >
                <span className="min-w-0 truncate">{c.name}</span>
                <span className="shrink-0 tabular-nums text-xs text-muted-foreground">
                  {c.count.toLocaleString()}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
      {jafariCollections.length > 0 && (
        <section
          className={cn(
            "rounded-xl border p-2 shadow-sm",
            "border-primary/30 bg-primary/[0.07] dark:border-primary/40 dark:bg-primary/[0.1]"
          )}
          aria-labelledby="sidebar-jafari-heading"
        >
          <div
            id="sidebar-jafari-heading"
            className="mb-2 flex items-center gap-2 border-b border-primary/20 px-2 pb-2 dark:border-primary/25"
          >
            <span
              className="h-2 w-2 shrink-0 rounded-full bg-primary shadow-[0_0_8px_rgba(0,209,160,0.5)]"
              aria-hidden
            />
            <p className="text-[11px] font-bold uppercase tracking-widest text-primary">
              Jafari
            </p>
            <span className="ml-auto rounded-md bg-primary/15 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-primary">
              {jafariCollections.length}
            </span>
          </div>
          <div className="space-y-0.5">
            {jafariCollections.map((c) => (
              <Link
                key={c.id}
                href={`/hadith/collection/${c.id}`}
                onClick={() => setCollectionSheetOpen(false)}
                className={collectionNavLinkClass(c.id)}
              >
                <span className="min-w-0 truncate">{c.name}</span>
                <span className="shrink-0 tabular-nums text-xs text-muted-foreground">
                  {c.count.toLocaleString()}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </nav>
  );

  return (
    <div
      className={cn(
        "flex w-full min-w-0 overflow-hidden",
        "h-[calc(100dvh-5rem)] min-h-[360px] sm:h-[calc(100dvh-6rem)] sm:min-h-[400px] lg:h-[calc(100dvh-8rem)]"
      )}
    >
      {/* Desktop sidebar */}
      <aside className="hidden w-56 shrink-0 flex-col overflow-hidden border-r bg-muted/25 dark:border-white/10 lg:flex xl:w-64">
        <div className="shrink-0 border-b bg-background/95 px-3 py-4 dark:border-white/10">
          <Link href="/hadith">
            <Button variant="ghost" size="sm" className="mb-3 w-full justify-start gap-2">
              <ArrowLeft className="h-4 w-4" />
              All collections
            </Button>
          </Link>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Collections
          </h2>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {loading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 12 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : (
            <div className="p-2 pr-1">{collectionList}</div>
          )}
        </div>
      </aside>

      <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top chrome — minimal on mobile so reading area stays visible */}
        <div className="shrink-0 border-b bg-background px-2 py-2 dark:border-white/10 sm:px-5 sm:py-3">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 sm:gap-3 xl:max-w-7xl lg:flex-row lg:items-center lg:justify-between lg:gap-4">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <Link href="/hadith">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-9 w-9 shrink-0 border-primary/20 bg-background/80 dark:bg-secondary/80 lg:h-10 lg:w-10 lg:hidden"
                  aria-label="Back to Hadith index"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
              </Link>
              {/* Mobile: one tight line + subtitle — no large card */}
              <div className="min-w-0 flex-1 lg:hidden">
                <p className="sr-only">Collection</p>
                <h1 className="truncate text-sm font-semibold leading-snug text-foreground">
                  {currentCollection?.name ?? (loading ? "…" : "Hadith")}
                </h1>
                <p className="truncate text-[11px] leading-tight text-muted-foreground">
                  {currentCollection
                    ? `${total.toLocaleString()} total${
                        hadiths.length < total ? ` · ${hadiths.length} loaded` : ""
                      }${hasMore ? " · +" : ""}`
                    : "Hadith"}
                </p>
              </div>
              {/* Desktop / lg+: compact hero card (not oversized) */}
              <div className="hidden min-w-0 flex-1 rounded-xl border border-primary/15 bg-gradient-to-br from-primary/[0.06] to-transparent px-3 py-2.5 dark:border-white/10 dark:from-primary/[0.09] lg:block lg:max-w-xl xl:max-w-2xl">
                <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground sm:text-xs">
                  Collection
                </p>
                <h1 className="text-balance text-base font-bold leading-tight sm:text-lg">
                  {currentCollection?.name ?? (loading ? "…" : "Hadith")}
                </h1>
                <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                  {currentCollection
                    ? `${total.toLocaleString()} in corpus${
                        hadiths.length < total
                          ? ` · ${hadiths.length.toLocaleString()} loaded`
                          : ""
                      }${hasMore ? " · more on scroll" : ""}`
                    : "Browse verified hadith with search and chapters"}
                </p>
              </div>
            </div>

            {collections.length > 0 && (
              <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center lg:max-w-xl">
                <Sheet open={collectionSheetOpen} onOpenChange={setCollectionSheetOpen}>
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
                      <SheetTitle>Jump to collection</SheetTitle>
                      <p className="text-xs text-muted-foreground">Sunni, then Jafari</p>
                    </SheetHeader>
                    <div className="min-h-0 flex-1 overflow-y-auto">{collectionList}</div>
                  </SheetContent>
                </Sheet>
                <Select
                  value={id}
                  onValueChange={(v) => {
                    window.location.href = `/hadith/collection/${v}`;
                  }}
                >
                  <SelectTrigger className="hidden h-9 w-full border-primary/20 bg-background text-sm dark:bg-secondary/50 sm:flex sm:h-10 sm:min-w-[12rem] md:min-w-[14rem]">
                    <SelectValue placeholder="Quick jump" />
                  </SelectTrigger>
                  <SelectContent>
                    {sunniCollections.length > 0 && (
                      <SelectGroup>
                        <SelectLabel className="text-xs uppercase text-muted-foreground">
                          Sunni
                        </SelectLabel>
                        {sunniCollections.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    )}
                    {jafariCollections.length > 0 && (
                      <SelectGroup>
                        <SelectLabel className="text-xs uppercase text-muted-foreground">
                          Jafari
                        </SelectLabel>
                        {jafariCollections.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    )}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          {(hadiths.length > 0 || filterQuery) && id && (
            <div className="mx-auto mt-2 w-full max-w-6xl sm:mt-3 xl:max-w-7xl">
              <FilterInput
                placeholder="Filter by number (5, 1–100) or keyword…"
                value={filterQuery}
                onChange={setFilterQuery}
                className="w-full"
                inputClassName={cn(
                  "h-10 text-sm sm:h-11 sm:text-base",
                  "border-primary/15 dark:border-white/12",
                  "bg-background/90 dark:bg-secondary",
                  "placeholder:text-muted-foreground/90"
                )}
              />
            </div>
          )}
        </div>

        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
          {loadingHadiths ? (
            <div className="mx-auto w-full max-w-6xl space-y-5 px-3 pb-8 pt-6 sm:px-4 xl:max-w-7xl">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="rounded-2xl border border-border/60 bg-muted/20 p-6 dark:border-white/10"
                >
                  <div className="mb-4 flex gap-2">
                    <Skeleton className="h-6 w-24 rounded-md" />
                    <Skeleton className="h-6 w-16 rounded-md" />
                  </div>
                  <Skeleton className="mb-3 h-8 w-full rounded-lg" />
                  <Skeleton className="mb-3 h-8 w-[92%] rounded-lg" />
                  <Skeleton className="h-24 w-full rounded-lg" />
                </div>
              ))}
            </div>
          ) : hadiths.length === 0 && id ? (
            filterQuery ? (
              <div className="mx-auto max-w-6xl px-4 py-10 xl:max-w-7xl">
                <p className="rounded-xl border border-dashed border-border/80 px-4 py-8 text-center text-muted-foreground">
                  No hadiths match &quot;{filterQuery}&quot;.
                </p>
              </div>
            ) : (
              <div className="mx-auto max-w-6xl px-4 py-8 xl:max-w-7xl">
                <EmptyState
                  title="No hadiths"
                  description="This collection has no hadiths. Add hadith.json to data/raw/ and run npm run preprocess."
                  actionLabel="View Setup"
                  actionHref="/"
                />
              </div>
            )
          ) : (
            <>
              {currentCollection && (
                <div className="sticky top-0 z-20 border-b border-border/60 bg-background/95 px-2 py-1.5 backdrop-blur supports-[backdrop-filter]:bg-background/90 dark:border-white/10 sm:px-4 sm:py-3">
                  <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4 md:gap-4 xl:max-w-7xl">
                    {/* Repeat title only from md+ — mobile already has it in the header */}
                    <div className="hidden min-w-0 items-center gap-3 md:flex">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/12 ring-1 ring-primary/20 dark:bg-primary/18 sm:h-10 sm:w-10 sm:rounded-xl">
                        <Library className="h-4 w-4 text-primary sm:h-5 sm:w-5" aria-hidden />
                      </div>
                      <div className="min-w-0">
                        <h2 className="truncate text-sm font-semibold tracking-tight sm:text-base md:text-lg">
                          {currentCollection.name}
                        </h2>
                        <p className="text-[11px] text-muted-foreground sm:text-xs md:text-sm">
                          {total.toLocaleString()} in corpus
                          {hadiths.length < total
                            ? ` · ${hadiths.length.toLocaleString()} shown`
                            : ""}
                          {hasMore ? " · load more below" : ""}
                        </p>
                      </div>
                    </div>
                    <div className="flex w-full flex-wrap items-center gap-2 md:w-auto md:justify-end">
                      <Badge variant="outline" className="h-6 shrink-0 px-1.5 text-[10px] capitalize sm:h-auto sm:px-2.5 sm:text-xs">
                        {currentCollection.sect === "jafri" ? "Jafari" : "Sunni"}
                      </Badge>
                      {chapterList.length > 0 && (
                        <Select
                          key={id}
                          value={jumpChapter}
                          onValueChange={(v) => {
                            onJumpChapter(v);
                          }}
                        >
                          <SelectTrigger className="h-8 min-h-8 flex-1 border-primary/20 text-xs sm:h-9 md:h-9 md:min-w-[12rem] md:flex-none md:text-sm sm:w-[min(100%,220px)]">
                            <SelectValue placeholder="Chapter" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__none__">Jump to chapter…</SelectItem>
                            {chapterList.map((ch) => (
                              <SelectItem key={ch} value={ch}>
                                {ch}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="relative w-full px-1.5 pb-8 pt-2 sm:px-4 sm:pt-4">
                <div
                  className="relative mx-auto w-full max-w-6xl xl:max-w-7xl"
                  style={{ height: virtualizer.getTotalSize() }}
                >
                  {virtualizer.getVirtualItems().map((vi) => {
                    const row = virtualRows[vi.index];
                    if (!row) return null;
                    return (
                      <div
                        key={vi.key}
                        data-index={vi.index}
                        ref={virtualizer.measureElement}
                        className="absolute left-0 top-0 w-full pb-5"
                        style={{ transform: `translateY(${vi.start}px)` }}
                      >
                        {row.kind === "chapter" ? (
                          <div
                            className="chapter-heading scroll-mt-28 border-b border-border/50 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground sm:scroll-mt-36 sm:pb-2 sm:text-xs md:text-sm"
                            id={`chapter-${encodeURIComponent(row.title)}`}
                          >
                            {row.title}
                          </div>
                        ) : (
                          <HadithCard
                            variant="compact"
                            reference={row.entry.reference}
                            arabic={row.entry.arabic}
                            urduTranslation={row.entry.urduTranslation}
                            englishTranslation={row.entry.englishTranslation}
                            collection={row.entry.collection}
                            collectionId={id}
                            sect={row.entry.sect ?? currentCollection?.sect ?? "sunni"}
                            grade={row.entry.grade ?? "Unknown"}
                            chapter={row.entry.chapter}
                            narrator={row.entry.narrator}
                            topic={row.entry.topic}
                            keywords={row.entry.keywords}
                            highlightTerms={highlightTerms}
                            deepLinkHighlight={
                              numTargetFromUrl != null &&
                              extractHadithNumberFromReference(row.entry.reference) ===
                                numTargetFromUrl
                            }
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {hasMore && !loadingHadiths && (
                <div className="mx-auto flex max-w-6xl justify-center px-3 pb-10 pt-1 sm:px-4 sm:pt-2 xl:max-w-7xl">
                  <Button
                    variant="outline"
                    size="default"
                    className="min-w-[10rem] sm:min-w-[12rem] md:text-base"
                    onClick={handleLoadMore}
                    disabled={loadingMore}
                  >
                    {loadingMore ? "Loading…" : "Load more"}
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
