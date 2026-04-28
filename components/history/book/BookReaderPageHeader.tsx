"use client";

import { useTranslationLanguage } from "@/contexts/TranslationContext";
import { Badge } from "@/components/ui/badge";
import type { BookManifest, BookNode } from "@/types/history-book";
import type { RawHistoryEntry } from "@/types/schema";
import { formatHistoryEra } from "@/lib/history/era-label";
import { manifestDisplayTitle, nodePrimaryHeading, runInLabelForNode } from "@/lib/history/book-reader-i18n";
import { cn } from "@/lib/utils";

export function BookReaderPageHeader({
  manifest,
  node,
  entry,
}: {
  manifest: BookManifest;
  node: BookNode;
  entry: RawHistoryEntry | null;
}) {
  const { language } = useTranslationLanguage();
  const run = runInLabelForNode(node, language);
  const h = nodePrimaryHeading(node, language);
  const book = manifestDisplayTitle(manifest, language);

  return (
    <header
      className="book-paper border-border/50 mb-8 max-w-[72ch] rounded-xl border bg-muted/20 px-4 py-5 sm:px-6 sm:py-6"
    >
      <p
        className={cn(
          "mb-1 text-xs font-medium text-primary",
          language === "english" && "uppercase tracking-wide"
        )}
        dir="auto"
      >
        {book}
      </p>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        {entry ? (
          <Badge variant="outline" className="text-[10px] uppercase sm:text-xs">
            {formatHistoryEra(String(entry.era))}
          </Badge>
        ) : null}
        {language === "urdu" ? (
          <span className="text-xs text-muted-foreground" dir="rtl" lang="ur">
            تعلیمی تاریخ
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">Tareekh al-Khulafa (study)</span>
        )}
      </div>
      {run ? (
        <p
          className="mb-2 text-sm font-medium text-primary/90"
          dir={language === "urdu" ? "rtl" : "ltr"}
          lang={language === "urdu" ? "ur" : "en"}
        >
          {run}
        </p>
      ) : null}
      <h1
        className={cn(
          "text-2xl font-bold tracking-tight sm:text-3xl",
          h.dir === "rtl" && "font-urdu text-right"
        )}
        id="section-title"
        dir={h.dir}
        lang={h.dir === "rtl" ? "ur" : "en"}
      >
        {h.text}
      </h1>
      {entry && node.sourceEntryId && node.id !== "intro" ? (
        <p
          className="mt-2 text-sm text-muted-foreground"
          dir={language === "urdu" ? "rtl" : "ltr"}
          lang={language === "urdu" ? "ur" : "en"}
        >
          {entry.name}
        </p>
      ) : null}
    </header>
  );
}
