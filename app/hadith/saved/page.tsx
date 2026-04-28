"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, Loader2, RefreshCw } from "lucide-react";
import { Container } from "@/components/layout/Container";
import { HadithCard } from "@/components/cards/HadithCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getBookmarkIds,
  parseBookmarkId,
  subscribeBookmarks,
} from "@/lib/hadith/bookmarks-storage";
import type {
  ResolveBookmarkItem,
  ResolvedHadithPayload,
} from "@/lib/hadith/bookmark-resolve-types";
import { hadithCollectionDeepHref } from "@/lib/references/hadith-links";

async function resolveBookmarks(ids: string[]): Promise<ResolveBookmarkItem[]> {
  const res = await fetch("/api/hadith/bookmarks/resolve", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(typeof err.error === "string" ? err.error : "Failed to load saved hadiths");
  }
  const data = (await res.json()) as { items?: ResolveBookmarkItem[] };
  return data.items ?? [];
}

function SavedCard({
  id,
  hadith,
}: {
  id: string;
  hadith: ResolvedHadithPayload;
}) {
  const parsed = parseBookmarkId(id);
  const collectionSlug = parsed?.collectionId && parsed.collectionId !== "global" ? parsed.collectionId : undefined;

  return (
    <li className="space-y-3">
      <HadithCard
        variant="compact"
        reference={hadith.reference}
        arabic={hadith.arabic}
        urduTranslation={hadith.urduTranslation}
        englishTranslation={hadith.englishTranslation}
        collection={hadith.collection}
        collectionId={collectionSlug}
        sect={hadith.sect}
        grade={hadith.grade}
        chapter={hadith.chapter}
        narrator={hadith.narrator}
        topic={hadith.topic}
        keywords={hadith.keywords}
      />
      {collectionSlug ? (
        <p className="px-1 text-sm">
          <Link
            href={hadithCollectionDeepHref(
              hadith.collection,
              hadith.reference,
              hadith.hadithNumber
            )}
            scroll={false}
            className="text-primary underline-offset-4 hover:underline"
          >
            Open in collection
          </Link>
        </p>
      ) : null}
    </li>
  );
}

function ErrorRow({ id, message }: { id: string; message: string }) {
  const parsed = parseBookmarkId(id);
  const slug = parsed?.collectionId && parsed.collectionId !== "global" ? parsed.collectionId : null;

  return (
    <li className="rounded-xl border border-destructive/25 bg-muted/30 px-4 py-4 text-sm dark:border-destructive/35">
      <p className="font-medium text-foreground">Could not load</p>
      <p className="mt-1 text-muted-foreground">{message}</p>
      <p className="mt-2 font-mono text-xs text-muted-foreground break-all">{id}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {slug ? (
          <Button variant="outline" size="sm" asChild>
            <Link href={`/hadith/collection/${encodeURIComponent(slug)}`} scroll={false}>
              Browse collection
            </Link>
          </Button>
        ) : null}
        <Button variant="ghost" size="sm" asChild>
          <Link href="/hadith" scroll={false}>
            Hadith index
          </Link>
        </Button>
      </div>
    </li>
  );
}

export default function SavedHadithsPage() {
  const [ids, setIds] = useState<string[]>([]);
  const [items, setItems] = useState<ResolveBookmarkItem[] | null>(null);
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
    return subscribeBookmarks(() => {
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
              Saved hadiths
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
          <p className="mt-4 text-lg font-medium text-foreground">No saved hadiths yet</p>
          <p className="mt-2 text-muted-foreground">
            Open a collection and tap the bookmark icon on a hadith to save it here.
          </p>
          <Button className="mt-6" asChild>
            <Link href="/hadith">Browse hadith collections</Link>
          </Button>
        </div>
      )}

      {!loading && !error && items && items.length > 0 && (
        <ul className="space-y-10">
          {items.map((row) =>
            "hadith" in row ? (
              <SavedCard key={row.id} id={row.id} hadith={row.hadith} />
            ) : (
              <ErrorRow key={row.id} id={row.id} message={row.error} />
            )
          )}
        </ul>
      )}
    </Container>
  );
}
