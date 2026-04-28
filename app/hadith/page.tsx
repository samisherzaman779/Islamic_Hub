"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Bookmark, ChevronRight, Library } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { FilterInput } from "@/components/filters/FilterInput";
import { Container } from "@/components/layout/Container";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { matchesText } from "@/lib/filters/text-filter";
import { JAFRI_COLLECTION_CANONICAL } from "@/lib/data/hadith-collection-definitions";
import { cn } from "@/lib/utils";

interface Collection {
  id: string;
  name: string;
  count: number;
  sect?: "sunni" | "jafri";
}

function CollectionCard({ c }: { c: Collection }) {
  const isJafari = c.sect === "jafri";
  return (
    <li>
      <Link
        href={`/hadith/collection/${c.id}`}
        className={cn(
          "group block h-full rounded-xl outline-none",
          "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        )}
        aria-label={`Open ${c.name}, ${c.count} hadiths`}
      >
        <Card
          className={cn(
            "h-full overflow-hidden rounded-xl border-border/70 transition-all duration-300",
            "group-hover:-translate-y-0.5 group-hover:border-primary/35 group-hover:shadow-md",
            "dark:border-white/10 dark:group-hover:border-primary/30 dark:group-hover:shadow-glow-sm"
          )}
        >
          <CardContent className="flex items-start gap-4 p-5 sm:gap-5 sm:p-6">
            <div
              className={cn(
                "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ring-1 transition-transform duration-300 group-hover:scale-105",
                isJafari
                  ? "bg-primary/12 text-primary ring-primary/20 dark:bg-primary/18"
                  : "bg-amber-500/12 text-amber-700 ring-amber-500/20 dark:text-amber-400"
              )}
              aria-hidden
            >
              <Library className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold leading-snug text-foreground sm:text-lg">
                {c.name}
              </p>
              <p className="mt-2 text-sm tabular-nums text-muted-foreground sm:text-[0.9375rem]">
                {c.count.toLocaleString()} hadiths
              </p>
              <Badge
                variant={isJafari ? "default" : "hadith"}
                className="mt-3 text-[0.6875rem] font-medium uppercase tracking-wide"
              >
                {isJafari ? "Jafari" : "Sunni"}
              </Badge>
            </div>
            <ChevronRight
              className="mt-1 h-5 w-5 shrink-0 text-muted-foreground opacity-0 transition-all duration-300 group-hover:translate-x-0.5 group-hover:text-primary group-hover:opacity-100 sm:h-6 sm:w-6"
              aria-hidden
            />
          </CardContent>
        </Card>
      </Link>
    </li>
  );
}

function CollectionGrid({ items }: { items: Collection[] }) {
  return (
    <ul
      className={cn(
        "grid gap-4 sm:gap-5",
        "grid-cols-1 sm:grid-cols-2",
        "xl:grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))]"
      )}
    >
      {items.map((c) => (
        <CollectionCard key={c.id} c={c} />
      ))}
    </ul>
  );
}

export default function HadithPage() {
  const router = useRouter();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterQuery, setFilterQuery] = useState("");
  const [sectTab, setSectTab] = useState<"all" | "sunni" | "jafri">("all");
  const [collectionJump, setCollectionJump] = useState("__none__");

  useEffect(() => {
    setLoading(true);
    const url =
      sectTab === "all"
        ? "/api/hadith/collections"
        : `/api/hadith/collections?sect=${sectTab}`;
    fetch(url)
      .then((res) => res.json())
      .then((data) => {
        if (data.collections) setCollections(data.collections);
      })
      .finally(() => setLoading(false));
  }, [sectTab]);

  const filteredCollections = useMemo(() => {
    if (!filterQuery.trim()) return collections;
    return collections.filter(
      (c) =>
        matchesText(c.name, filterQuery) || matchesText(c.id, filterQuery)
    );
  }, [collections, filterQuery]);

  const sunniCollections = useMemo(
    () => filteredCollections.filter((c) => (c.sect ?? "sunni") === "sunni"),
    [filteredCollections]
  );
  const jafriCollections = useMemo(
    () => filteredCollections.filter((c) => c.sect === "jafri"),
    [filteredCollections]
  );

  /** Shown when chunks.json has no hadith with sect=jafri (raw files empty or not preprocessed). */
  const JafariDataHint = () => (
    <div className="rounded-xl border border-dashed border-primary/25 bg-muted/30 p-6 text-sm dark:border-primary/35 sm:p-8">
      <p className="mb-2 font-medium text-foreground">
        Jafari collections are not loaded yet
      </p>
      <p className="mb-4 text-muted-foreground">
        This page only lists books that appear in{" "}
        <code className="rounded bg-muted px-1">chunks.json</code> after preprocess.{" "}
        <code className="rounded bg-muted px-1">npm run rebuild-index</code> only embeds those chunks — it does not pull Jafari text by itself. Your{" "}
        <code className="rounded bg-muted px-1">data/raw/hadith-jafri/*.json</code> files are still empty arrays (
        <code className="rounded bg-muted px-1">[]</code>), so preprocess logs no lines like{" "}
        <code className="rounded bg-muted px-1">hadith-jafri/al-kafi.json: N rows</code> with N &gt; 0. Add <strong>verified</strong> Twelver hadith as JSON objects (with{" "}
        <code className="rounded bg-muted px-1">collection</code>, <code className="rounded bg-muted px-1">book</code>,{" "}
        <code className="rounded bg-muted px-1">hadith_number</code>, <code className="rounded bg-muted px-1">arabic</code>, etc. —{" "}
        <code className="rounded bg-muted px-1">sect</code> is set automatically for this folder), then run{" "}
        <code className="rounded bg-muted px-1">npm run preprocess</code> and{" "}
        <code className="rounded bg-muted px-1">npm run rebuild-index</code>. The app reloads{" "}
        <code className="rounded bg-muted px-1">chunks.json</code> when the file changes on disk.
      </p>
      <p className="mb-2 font-medium text-foreground/90">Planned Jafari collections:</p>
      <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
        {JAFRI_COLLECTION_CANONICAL.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-muted-foreground">
        See <code className="rounded bg-muted px-1">data/raw/HADITH_SOURCES.txt</code> for trusted
        sources. Do not paste unverified text.
      </p>
    </div>
  );

  return (
    <Container maxWidth="2xl" className="py-8 sm:py-10 lg:py-12">
      {/* Hero */}
      <header className="relative mb-10 overflow-hidden rounded-2xl border border-primary/15 bg-gradient-to-br from-primary/[0.07] via-transparent to-transparent px-5 py-8 sm:mb-12 sm:px-8 sm:py-10 dark:border-white/10 dark:from-primary/[0.1]">
        <div
          className="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full bg-primary/10 blur-3xl"
          aria-hidden
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
          <div className="min-w-0 flex-1">
            <h1 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">Hadith</h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Browse verified Sunni and Jafari collections — open a book to read hadith with search and
              filters.
            </p>
          </div>
          <Link
            href="/hadith/saved"
            className="inline-flex shrink-0 items-center gap-2 self-end rounded-lg border border-primary/20 bg-background/80 px-4 py-2.5 text-sm font-medium text-primary shadow-sm transition-colors hover:border-primary/35 hover:bg-primary/5 dark:border-white/10 dark:hover:bg-primary/10 sm:self-start"
          >
            <Bookmark className="h-4 w-4" aria-hidden />
            View saved
          </Link>
        </div>
      </header>

      {/* Full browse CTA */}
      <section className="mb-10 sm:mb-12" aria-labelledby="browse-all-hadith">
        <h2 id="browse-all-hadith" className="sr-only">
          Browse all hadith
        </h2>
        <Link href="/hadith/full" className="group block">
          <Card
            className={cn(
              "overflow-hidden border-primary/20 transition-all duration-300",
              "hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg",
              "dark:border-primary/25 dark:hover:shadow-glow-sm"
            )}
          >
            <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:gap-6 sm:p-6">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/15 text-primary ring-1 ring-primary/20 transition-transform duration-300 group-hover:scale-105 dark:bg-primary/20">
                <BookOpen className="h-7 w-7" aria-hidden />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-semibold tracking-tight sm:text-xl">Browse all hadiths</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  Read across every loaded collection in one continuous view — ideal for search and
                  long reading sessions.
                </p>
              </div>
              <ChevronRight
                className="h-5 w-5 shrink-0 text-primary opacity-70 transition-transform duration-300 group-hover:translate-x-1 group-hover:opacity-100 sm:h-6 sm:w-6"
                aria-hidden
              />
            </CardContent>
          </Card>
        </Link>
      </section>

      {/* Filters + grid */}
      <section
        className="rounded-2xl border border-border/60 bg-muted/20 px-4 py-8 dark:border-white/10 dark:bg-muted/10 sm:px-6 sm:py-10"
        aria-labelledby="collections-heading"
      >
        <div className="mb-8 flex flex-col gap-6">
          <Tabs
            value={sectTab}
            onValueChange={(v) => setSectTab(v as "all" | "sunni" | "jafri")}
            className="w-full"
          >
            <TabsList
              className={cn(
                "grid h-auto w-full grid-cols-3 gap-1 rounded-xl p-1 sm:max-w-lg",
                "bg-muted/80 dark:bg-muted/50"
              )}
            >
              <TabsTrigger
                value="all"
                className="rounded-lg px-3 py-2.5 text-sm sm:text-base"
              >
                All
              </TabsTrigger>
              <TabsTrigger
                value="sunni"
                className="rounded-lg px-3 py-2.5 text-sm sm:text-base"
              >
                Sunni
              </TabsTrigger>
              <TabsTrigger
                value="jafri"
                className="rounded-lg px-3 py-2.5 text-sm sm:text-base"
              >
                Jafari
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
            <div className="min-w-0">
              <h2
                id="collections-heading"
                className="text-xl font-bold tracking-tight sm:text-2xl"
              >
                Collections
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                Filter by name or ID, jump to a book from the menu, or tap a card below.
              </p>
            </div>
            {!loading && collections.length > 0 && (
              <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center lg:max-w-2xl lg:shrink-0">
                <Select
                  value={collectionJump}
                  onValueChange={(v) => {
                    setCollectionJump("__none__");
                    if (v !== "__none__") router.push(`/hadith/collection/${v}`);
                  }}
                >
                  <SelectTrigger
                    className={cn(
                      "h-11 w-full border-primary/20 bg-background dark:bg-secondary/50 sm:min-w-[14rem] sm:max-w-[16rem]"
                    )}
                  >
                    <SelectValue placeholder="Jump to collection…" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__" className="text-muted-foreground">
                      Jump to collection…
                    </SelectItem>
                    {filteredCollections.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FilterInput
                  placeholder="Filter by name (e.g. bukhari, kafi)…"
                  value={filterQuery}
                  onChange={setFilterQuery}
                  className="min-w-0 flex-1 sm:min-w-[12rem]"
                  inputClassName={cn(
                    "h-11 text-base",
                    "border-primary/15 dark:border-white/12",
                    "bg-background/90 dark:bg-secondary",
                    "placeholder:text-muted-foreground/90"
                  )}
                />
              </div>
            )}
          </div>
        </div>

        {loading ? (
          <div
            className={cn(
              "grid gap-4 sm:gap-5",
              "grid-cols-1 sm:grid-cols-2",
              "xl:grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))]"
            )}
          >
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-[8.5rem] rounded-xl" />
            ))}
          </div>
        ) : collections.length === 0 ? (
          sectTab === "jafri" ? (
            <JafariDataHint />
          ) : (
            <p className="rounded-xl border border-dashed border-border/80 px-4 py-10 text-center text-muted-foreground">
              No hadith data. Add hadith.json to <code className="rounded bg-muted px-1.5 py-0.5 text-foreground">data/raw/</code> and run{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-foreground">npm run preprocess</code>.
            </p>
          )
        ) : filteredCollections.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border/80 px-4 py-10 text-center text-muted-foreground">
            No collections match &quot;{filterQuery}&quot; for this filter. Try another keyword.
          </p>
        ) : (
          <div className="space-y-12 sm:space-y-14">
            {(sectTab === "all" || sectTab === "sunni") && sunniCollections.length > 0 && (
              <section aria-labelledby="sunni-collections-heading">
                <div className="mb-6 flex flex-wrap items-baseline gap-2 sm:mb-8">
                  <h3
                    id="sunni-collections-heading"
                    className="text-lg font-semibold tracking-tight text-foreground sm:text-xl"
                  >
                    Sunni collections
                  </h3>
                  <span className="text-sm tabular-nums text-muted-foreground">
                    ({sunniCollections.length})
                  </span>
                </div>
                <CollectionGrid items={sunniCollections} />
              </section>
            )}
            {(sectTab === "all" || sectTab === "jafri") && (
              <section aria-labelledby="jafari-collections-heading">
                <div className="mb-6 flex flex-wrap items-baseline gap-2 sm:mb-8">
                  <h3
                    id="jafari-collections-heading"
                    className="text-lg font-semibold tracking-tight text-foreground sm:text-xl"
                  >
                    Jafari collections
                  </h3>
                  {jafriCollections.length > 0 && (
                    <span className="text-sm tabular-nums text-muted-foreground">
                      ({jafriCollections.length})
                    </span>
                  )}
                </div>
                {jafriCollections.length > 0 ? (
                  <CollectionGrid items={jafriCollections} />
                ) : (
                  <JafariDataHint />
                )}
              </section>
            )}
          </div>
        )}
      </section>
    </Container>
  );
}
