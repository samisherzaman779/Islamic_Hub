"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, Loader2, RefreshCw } from "lucide-react";
import { Container } from "@/components/layout/Container";
import { AyahCard } from "@/components/cards/AyahCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getBookmarkIds,
  parseBookmarkId,
  subscribeQuranBookmarks,
} from "@/lib/quran/bookmarks-storage";
import type {
  ResolveQuranBookmarkItem,
  ResolvedQuranAyahPayload,
} from "@/lib/quran/bookmark-resolve-types";
import { quranSurahDeepHref } from "@/lib/references/quran-links";

async function resolveBookmarks(ids: string[]): Promise<ResolveQuranBookmarkItem[]> {
  const res = await fetch("/api/quran/bookmarks/resolve", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(typeof err.error === "string" ? err.error : "Failed to load saved ayahs");
  }
  const data = (await res.json()) as { items?: ResolveQuranBookmarkItem[] };
  return data.items ?? [];
}

function SavedAyahBlock({
  payload,
}: {
  payload: ResolvedQuranAyahPayload;
}) {
  const { surah, ayahNumber, surahInfo } = payload;
  const label = surahInfo
    ? `${surahInfo.transliteration} · ${ayahNumber}`
    : `Surah ${surah} · Ayah ${ayahNumber}`;

  return (
    <li className="space-y-3">
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      <AyahCard
        ayahNumber={ayahNumber}
        arabic={payload.arabic}
        urduTranslation={payload.urduTranslation}
        englishTranslation={payload.englishTranslation}
        surah={surah}
      />
      <p className="px-1 text-sm">
        <Link
          href={quranSurahDeepHref(surah, ayahNumber)}
          scroll={false}
          className="text-primary underline-offset-4 hover:underline"
        >
          Open in Quran reader
        </Link>
      </p>
    </li>
  );
}

function ErrorRow({ id, message }: { id: string; message: string }) {
  const parsed = parseBookmarkId(id);
  const surah = parsed?.surah;

  return (
    <li className="rounded-xl border border-destructive/25 bg-muted/30 px-4 py-4 text-sm dark:border-destructive/35">
      <p className="font-medium text-foreground">Could not load</p>
      <p className="mt-1 text-muted-foreground">{message}</p>
      <p className="mt-2 font-mono text-xs text-muted-foreground break-all">{id}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {surah != null && surah >= 1 && surah <= 114 ? (
          <Button variant="outline" size="sm" asChild>
            <Link href={`/quran/surah/${surah}`} scroll={false}>
              Open surah
            </Link>
          </Button>
        ) : null}
        <Button variant="ghost" size="sm" asChild>
          <Link href="/quran" scroll={false}>
            Quran index
          </Link>
        </Button>
      </div>
    </li>
  );
}

export default function SavedAyahsPage() {
  const [ids, setIds] = useState<string[]>([]);
  const [items, setItems] = useState<ResolveQuranBookmarkItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const nextIds = getBookmarkIds();
    setIds(nextIds);
    if (nextIds.length === 0) {
      setItems([]);
      setError(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const resolved = await resolveBookmarks(nextIds);
      setItems(resolved);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setItems(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    return subscribeQuranBookmarks(() => {
      void load();
    });
  }, [load]);

  const empty = !loading && ids.length === 0;

  return (
    <Container maxWidth="2xl" className="py-8 sm:py-10 lg:py-12">
      <header className="mb-8 sm:mb-10">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">
              Saved ayahs
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Bookmarks are stored on this device only. They are not synced to an account.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={() => void load()}
            disabled={loading}
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <RefreshCw className="h-4 w-4" aria-hidden />
            )}
            Refresh
          </Button>
        </div>
      </header>

      {error && (
        <div
          className="mb-8 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-4 dark:border-destructive/40"
          role="alert"
        >
          <p className="font-medium text-destructive">{error}</p>
          <Button variant="secondary" size="sm" className="mt-3" onClick={() => void load()}>
            Try again
          </Button>
        </div>
      )}

      {loading && !error && (
        <ul className="space-y-8">
          {(ids.length > 0 ? ids : ["a", "b", "c"]).map((id) => (
            <li key={id}>
              <Skeleton className="h-48 w-full rounded-xl" />
            </li>
          ))}
        </ul>
      )}

      {empty && (
        <div className="rounded-2xl border border-dashed border-primary/25 bg-muted/20 px-6 py-12 text-center dark:border-primary/35 sm:px-10">
          <Bookmark className="mx-auto h-12 w-12 text-muted-foreground" aria-hidden />
          <p className="mt-4 text-lg font-medium text-foreground">No saved ayahs yet</p>
          <p className="mt-2 text-muted-foreground">
            Open a surah or the full Quran and tap the bookmark on a verse to save it here.
          </p>
          <Button className="mt-6" asChild>
            <Link href="/quran">Browse Quran</Link>
          </Button>
        </div>
      )}

      {!loading && !error && items && items.length > 0 && (
        <ul className="space-y-10">
          {items.map((row) =>
            "ayah" in row ? (
              <SavedAyahBlock key={row.id} payload={row.ayah} />
            ) : (
              <ErrorRow key={row.id} id={row.id} message={row.error} />
            )
          )}
        </ul>
      )}
    </Container>
  );
}
