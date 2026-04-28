"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, ChevronLeft, ChevronRight, List } from "lucide-react";
import { useTranslationLanguage } from "@/contexts/TranslationContext";
import type { BookManifest } from "@/types/history-book";
import { type TocItem } from "@/lib/history/book-manifest";
import {
  getFirstReadableDescendantId,
  getReadingPathSet,
  toReaderPath,
} from "@/lib/history/book-manifest";
import {
  bookContentsLabel,
  bookNextLabel,
  bookPrevLabel,
  bookSheetTocTitle,
  tocNodeLabel,
} from "@/lib/history/book-reader-i18n";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const LS_KEY = "historyReader:lastNodeId";

function TocBranch({
  manifest,
  items,
  currentId,
  depth,
  onNavigate,
  lang,
}: {
  manifest: BookManifest;
  items: TocItem[];
  currentId: string;
  depth: number;
  onNavigate?: () => void;
  lang: "urdu" | "english";
}) {
  const path = getReadingPathSet(manifest, currentId);
  return (
    <ul className={cn("space-y-0.5", depth > 0 && "ms-2 border-s border-border/50 ps-2")}>
      {items.map(({ node, children }) => {
        const hrefId = getFirstReadableDescendantId(manifest, node.id) ?? node.id;
        const href = toReaderPath(hrefId);
        const isCurrent = node.id === currentId;
        const onPath = path.has(node.id);
        const t = tocNodeLabel(node, lang);
        return (
          <li key={node.id}>
            <Link
              href={href}
              onClick={() => onNavigate?.()}
              className={cn(
                "block rounded-md py-1 text-sm transition-colors hover:bg-muted/60",
                depth === 0 && "ps-1",
                onPath && "text-foreground",
                !onPath && "text-muted-foreground",
                isCurrent && "bg-primary/10 font-semibold text-primary"
              )}
            >
              <span className="block" dir="auto">
                <span
                  className={cn(
                    "block text-base leading-snug",
                    t.primaryDir === "rtl" && "font-urdu text-right"
                  )}
                  dir={t.primaryDir}
                  lang={t.primaryDir === "rtl" ? "ur" : "en"}
                >
                  {t.primary}
                </span>
                {t.secondary ? (
                  <span className="block text-[0.75rem] leading-tight text-muted-foreground">
                    {t.secondary}
                  </span>
                ) : null}
              </span>
            </Link>
            {children.length > 0 ? (
              <TocBranch
                manifest={manifest}
                items={children}
                currentId={currentId}
                depth={depth + 1}
                onNavigate={onNavigate}
                lang={lang}
              />
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

export function BookReaderClient({
  manifest,
  toc,
  currentId,
  prevId,
  nextId,
  children,
}: {
  manifest: BookManifest;
  toc: TocItem[];
  currentId: string;
  prevId: string | null;
  nextId: string | null;
  children: React.ReactNode;
}) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const { language } = useTranslationLanguage();

  useEffect(() => {
    try {
      localStorage.setItem(LS_KEY, currentId);
    } catch {
      /* ignore */
    }
  }, [currentId]);

  return (
    <div className="min-h-screen pb-28 sm:pb-10">
      <div className="mx-auto flex w-full max-w-6xl gap-8 px-4 py-6 sm:px-6 lg:py-10">
        <aside
          className="hidden w-72 shrink-0 lg:block"
          dir={language === "urdu" ? "rtl" : "ltr"}
        >
          <div className="sticky top-24 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-xl border border-border/50 bg-card/30 p-4 pe-2">
            <h2
              className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground"
              lang={language === "urdu" ? "ur" : "en"}
            >
              <BookOpen className="h-4 w-4 shrink-0" aria-hidden />
              {bookContentsLabel(language)}
            </h2>
            <TocBranch
              manifest={manifest}
              items={toc}
              currentId={currentId}
              depth={0}
              lang={language}
            />
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          {children}
          <div className="mt-6 hidden max-w-4xl items-center justify-between gap-4 sm:flex">
            <Button variant="outline" size="sm" className="gap-1" disabled={!prevId} asChild={!!prevId}>
              {prevId ? (
                <Link href={toReaderPath(prevId)}>
                  <ChevronLeft className="h-4 w-4" />
                  {bookPrevLabel(language)}
                </Link>
              ) : (
                <span>{bookPrevLabel(language)}</span>
              )}
            </Button>
            <Button variant="outline" size="sm" className="gap-1" disabled={!nextId} asChild={!!nextId}>
              {nextId ? (
                <Link href={toReaderPath(nextId)}>
                  {bookNextLabel(language)}
                  <ChevronRight className="h-4 w-4" />
                </Link>
              ) : (
                <span>{bookNextLabel(language)}</span>
              )}
            </Button>
          </div>
        </div>
      </div>

      <nav
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-border/80 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 sm:hidden"
        aria-label={language === "urdu" ? "سیکشن کی رہنمائی" : "Section navigation"}
      >
        <div className="mx-auto flex max-w-lg items-stretch justify-between gap-1 px-2 py-2 safe-area-pb">
          <Button variant="ghost" className="flex-1 gap-0.5" disabled={!prevId} asChild={!!prevId}>
            {prevId ? (
              <Link href={toReaderPath(prevId)}>
                <ChevronLeft className="h-4 w-4" />
                {bookPrevLabel(language)}
              </Link>
            ) : (
              <span>
                <ChevronLeft className="h-4 w-4 opacity-30" />
                {bookPrevLabel(language)}
              </span>
            )}
          </Button>

          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <Button type="button" variant="secondary" className="shrink-0 gap-1 px-3">
                <List className="h-4 w-4" />
                {bookContentsLabel(language)}
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[min(100vw,20rem)] overflow-y-auto">
              <SheetHeader>
                <SheetTitle className="text-left" lang={language === "urdu" ? "ur" : "en"}>
                  {bookSheetTocTitle(language)}
                </SheetTitle>
              </SheetHeader>
              <div className="mt-4">
                <TocBranch
                  manifest={manifest}
                  items={toc}
                  currentId={currentId}
                  depth={0}
                  onNavigate={() => setSheetOpen(false)}
                  lang={language}
                />
              </div>
            </SheetContent>
          </Sheet>

          <Button variant="ghost" className="flex-1 gap-0.5" disabled={!nextId} asChild={!!nextId}>
            {nextId ? (
              <Link href={toReaderPath(nextId)}>
                {bookNextLabel(language)}
                <ChevronRight className="h-4 w-4" />
              </Link>
            ) : (
              <span>
                {bookNextLabel(language)}
                <ChevronRight className="h-4 w-4 opacity-30" />
              </span>
            )}
          </Button>
        </div>
      </nav>
    </div>
  );
}
