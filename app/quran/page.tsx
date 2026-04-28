"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { BookOpen, Bookmark, ChevronRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { FilterInput } from "@/components/filters/FilterInput";
import { filterSurahs } from "@/lib/filters/surah-filter";
import { Container } from "@/components/layout/Container";
import { cn } from "@/lib/utils";
import { honorProphetMuhammadFull } from "@/lib/islamic/salawat";

interface SurahInfo {
  number: number;
  arabic: string;
  transliteration: string;
  ayahCount: number;
}

export default function QuranPage() {
  const [surahs, setSurahs] = useState<SurahInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterQuery, setFilterQuery] = useState("");

  useEffect(() => {
    fetch("/api/quran/surahs")
      .then((res) => res.json())
      .then((data) => {
        if (data.surahs) setSurahs(data.surahs);
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredSurahs = useMemo(
    () => filterSurahs(surahs, filterQuery),
    [surahs, filterQuery]
  );

  return (
    <Container maxWidth="2xl" className="py-8 sm:py-10 lg:py-12">
      {/* Page intro */}
      <header className="relative mb-10 overflow-hidden rounded-2xl border border-primary/15 bg-gradient-to-br from-primary/[0.07] via-transparent to-transparent px-5 py-8 sm:mb-12 sm:px-8 sm:py-10 dark:border-white/10 dark:from-primary/[0.1]">
        <div
          className="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full bg-primary/10 blur-3xl"
          aria-hidden
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
          <div className="min-w-0 flex-1">
            <h1 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">Quran</h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Read and search all 114 Surahs with Urdu translation — open any Surah for ayah-by-ayah
              reading.
            </p>
          </div>
          <Link
            href="/quran/saved"
            className="inline-flex shrink-0 items-center gap-2 self-end rounded-lg border border-primary/20 bg-background/80 px-4 py-2.5 text-sm font-medium text-primary shadow-sm transition-colors hover:border-primary/35 hover:bg-primary/5 dark:border-white/10 dark:hover:bg-primary/10 sm:self-start"
          >
            <Bookmark className="h-4 w-4" aria-hidden />
            View saved
          </Link>
        </div>
      </header>

      {/* Full mushaf CTA */}
      <section className="mb-10 sm:mb-12" aria-labelledby="browse-full-quran">
        <h2 id="browse-full-quran" className="sr-only">
          Browse full Quran
        </h2>
        <Link href="/quran/full" className="group block">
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
                <h3 className="text-lg font-semibold tracking-tight sm:text-xl">Browse Full Quran</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  Continuous view of all surahs — ideal for reading cover-to-cover or long sessions.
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

      {/* Surah grid region */}
      <section
        className="rounded-2xl border border-border/60 bg-muted/20 px-4 py-8 dark:border-white/10 dark:bg-muted/10 sm:px-6 sm:py-10"
        aria-labelledby="select-surah-heading"
      >
        <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
          <div>
            <h2 id="select-surah-heading" className="text-xl font-bold tracking-tight sm:text-2xl">
              Select Surah
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Jump to a surah by number or name. Use the filter for ranges (e.g.{" "}
              <span className="font-mono text-xs text-foreground/80">1-10</span>) or Arabic / English
              names.
            </p>
          </div>
          {!loading && surahs.length > 0 && (
            <FilterInput
              placeholder="Filter: number, name, range (e.g. 2, baqarah, 1-10)…"
              value={filterQuery}
              onChange={setFilterQuery}
              className="w-full lg:max-w-md lg:shrink-0"
              inputClassName={cn(
                "h-11 text-base",
                "border-primary/15 dark:border-white/12",
                "bg-background/90 dark:bg-secondary",
                "placeholder:text-muted-foreground/90"
              )}
            />
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
            {Array.from({ length: 12 }).map((_, i) => (
              <Skeleton key={i} className="h-[7.5rem] rounded-xl" />
            ))}
          </div>
        ) : surahs.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border/80 px-4 py-8 text-center text-muted-foreground">
            No data. Run <code className="rounded bg-muted px-1.5 py-0.5 text-foreground">npm run preprocess</code>.
          </p>
        ) : filteredSurahs.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border/80 px-4 py-8 text-center text-muted-foreground">
            No surahs match &quot;{filterQuery}&quot;. Try a different name or range.
          </p>
        ) : (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
            {filteredSurahs.map((s) => (
              <li key={s.number}>
                <Link
                  href={`/quran/surah/${s.number}`}
                  className={cn(
                    "group block h-full rounded-xl outline-none",
                    "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  )}
                >
                  <Card
                    className={cn(
                      "h-full rounded-xl border-border/70 transition-all duration-300",
                      "group-hover:-translate-y-0.5 group-hover:border-primary/35 group-hover:shadow-md",
                      "dark:border-white/10 dark:group-hover:border-primary/30 dark:group-hover:shadow-glow-sm"
                    )}
                  >
                    <CardContent className="flex items-start gap-4 p-5">
                      <div
                        className={cn(
                          "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-semibold tabular-nums",
                          "bg-primary/12 text-primary ring-1 ring-primary/20",
                          "transition-transform duration-300 group-hover:scale-105 dark:bg-primary/18"
                        )}
                      >
                        {s.number}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-arabic text-xl leading-snug text-foreground sm:text-[1.35rem]">
                          {honorProphetMuhammadFull(s.arabic)}
                        </p>
                        <p className="mt-1 truncate text-sm font-medium text-foreground/85">
                          {honorProphetMuhammadFull(s.transliteration)}
                        </p>
                        <p className="mt-2 text-sm text-muted-foreground/95">
                          {s.ayahCount} ayahs
                        </p>
                      </div>
                      <ChevronRight
                        className="mt-1 h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition-all duration-300 group-hover:translate-x-0.5 group-hover:text-primary group-hover:opacity-100"
                        aria-hidden
                      />
                    </CardContent>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Container>
  );
}
