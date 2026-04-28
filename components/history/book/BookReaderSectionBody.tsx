"use client";

import type { ReactNode } from "react";
import { CalendarClock } from "lucide-react";
import { useTranslationLanguage } from "@/contexts/TranslationContext";
import type { BookNode } from "@/types/history-book";
import type { RawHistoryEntry } from "@/types/schema";
import { KeywordHighlight } from "../KeywordHighlight";
import { cn } from "@/lib/utils";
import {
  noContentMessage,
  noTimelineMessage,
  timelineDateHint,
} from "@/lib/history/book-reader-i18n";

function emFromStatic(text: string, className?: string) {
  const parts = text.split(/(\*[^*]+\*)/g);
  return (
    <span className={className}>
      {parts.map((p, i) =>
        p.startsWith("*") && p.endsWith("*") ? (
          <em key={i} className="text-foreground/95 not-italic">
            {p.slice(1, -1)}
          </em>
        ) : (
          <span key={i}>{p}</span>
        )
      )}
    </span>
  );
}

function FallbackLine({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className="space-y-1 border-t border-border/30 pt-3">
      <p className="text-[0.65rem] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      {children}
    </div>
  );
}

export function BookReaderSectionBody({
  node,
  entry,
  className,
}: {
  node: BookNode;
  entry: RawHistoryEntry | null;
  className?: string;
}) {
  const { language: lang } = useTranslationLanguage();
  const ur = lang === "urdu";

  if (node.segment === "front") {
    const u = node.staticUrdu?.trim();
    const e = node.staticEn?.trim();
    if (ur && u) {
      return (
        <div className={cn("space-y-4 text-sm leading-[1.85] sm:text-base", className)}>
          <p
            dir="rtl"
            lang="ur"
            className="font-urdu text-right text-lg leading-[2] text-foreground/95"
          >
            {emFromStatic(u)}
          </p>
          {e && (
            <FallbackLine label="English (reference)">
              <p dir="ltr" lang="en" className="text-sm text-muted-foreground">
                {emFromStatic(e)}
              </p>
            </FallbackLine>
          )}
        </div>
      );
    }
    if (lang === "english" && e) {
      return (
        <div className={cn("space-y-4 text-sm leading-[1.85] sm:text-base", className)}>
          <p dir="ltr" lang="en" className="text-foreground/95">
            {emFromStatic(e)}
          </p>
          {u && (
            <FallbackLine label="اردو (حوالہ)">
              <p dir="rtl" lang="ur" className="font-urdu text-right text-base leading-[2] text-muted-foreground">
                {emFromStatic(u)}
              </p>
            </FallbackLine>
          )}
        </div>
      );
    }
    if (u || e) {
      return (
        <div className={cn("space-y-4", className)}>
          {u ? (
            <p
              dir="rtl"
              lang="ur"
              className="font-urdu text-right text-lg leading-[2] text-foreground/95"
            >
              {emFromStatic(u)}
            </p>
          ) : null}
          {e ? (
            <p dir="ltr" lang="en" className="text-muted-foreground">
              {emFromStatic(e)}
            </p>
          ) : null}
        </div>
      );
    }
    return <p className="text-muted-foreground">{noContentMessage(lang)}</p>;
  }

  if (!entry) {
    return <p className="text-muted-foreground">{noContentMessage(lang)}</p>;
  }

  const kws = [
    ...(entry.keywords ?? []),
    entry.name,
    ...((entry.sections ?? []).flatMap((s) => s.keywords ?? [])),
  ];

  if (node.segment === "summary") {
    const su = entry.summary_urdu?.trim();
    const se = entry.summary_en?.trim();
    if (ur && su) {
      return (
        <div className={cn("space-y-4", className)}>
          <p
            dir="rtl"
            lang="ur"
            className="font-urdu text-right text-lg leading-[2] text-foreground/95"
          >
            <KeywordHighlight text={su} terms={kws} />
          </p>
          {se ? (
            <FallbackLine label="English (reference)">
              <p dir="ltr" lang="en" className="text-sm text-muted-foreground leading-relaxed">
                <KeywordHighlight text={se} terms={kws} />
              </p>
            </FallbackLine>
          ) : null}
        </div>
      );
    }
    if (lang === "english" && se) {
      return (
        <div className={cn("space-y-4", className)}>
          <p dir="ltr" lang="en" className="text-foreground/95 leading-relaxed">
            <KeywordHighlight text={se} terms={kws} />
          </p>
          {su ? (
            <FallbackLine label="اردو (حوالہ)">
              <p
                dir="rtl"
                lang="ur"
                className="font-urdu text-right text-base leading-[2] text-muted-foreground"
              >
                <KeywordHighlight text={su} terms={kws} />
              </p>
            </FallbackLine>
          ) : null}
        </div>
      );
    }
    if (su || se) {
      return (
        <div className={cn("space-y-4", className)}>
          {su ? (
            <p
              dir="rtl"
              lang="ur"
              className="font-urdu text-right text-lg leading-[2] text-foreground/95"
            >
              <KeywordHighlight text={su} terms={kws} />
            </p>
          ) : null}
          {se ? (
            <p dir="ltr" lang="en" className="text-muted-foreground leading-relaxed">
              <KeywordHighlight text={se} terms={kws} />
            </p>
          ) : null}
        </div>
      );
    }
    return <p className="text-muted-foreground">{noContentMessage(lang)}</p>;
  }

  if (node.segment === "timeline") {
    const items = entry.timeline ?? [];
    if (items.length === 0) {
      return <p className="text-muted-foreground">{noTimelineMessage(lang)}</p>;
    }
    return (
      <div className={className}>
        <ul className="relative ms-1 space-y-4 border-s border-border/80 ps-4 sm:ps-6">
          {items.map((t, i) => {
            const primaryUr = t.urdu?.trim();
            const ev = t.event;
            if (ur) {
              const body = primaryUr || ev;
              return (
                <li key={i} className="relative">
                  <span className="absolute -start-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-primary bg-background" />
                  <p className="text-xs font-medium text-primary sm:text-sm" dir="ltr" lang="en">
                    {t.year}
                  </p>
                  <p
                    className="font-urdu text-foreground/90"
                    dir="rtl"
                    lang={primaryUr ? "ur" : "en"}
                  >
                    <KeywordHighlight text={body} terms={kws} />
                  </p>
                  {primaryUr && ev && ev !== body ? (
                    <p dir="ltr" lang="en" className="mt-1 text-xs text-muted-foreground">
                      <KeywordHighlight text={ev} terms={kws} />
                    </p>
                  ) : null}
                </li>
              );
            }
            return (
              <li key={i} className="relative">
                <span className="absolute -start-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-primary bg-background" />
                <p className="text-xs font-medium text-primary sm:text-sm" dir="ltr" lang="en">
                  {t.year}
                </p>
                <p className="text-foreground/90" dir="ltr" lang="en">
                  <KeywordHighlight text={ev} terms={kws} />
                </p>
                {primaryUr ? (
                  <p
                    dir="rtl"
                    lang="ur"
                    className="font-urdu mt-1 text-right text-sm text-muted-foreground"
                  >
                    {primaryUr}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
        <p
          className="mt-4 flex items-start gap-1.5 text-xs text-muted-foreground sm:text-sm"
          dir={ur ? "rtl" : "ltr"}
          lang={ur ? "ur" : "en"}
        >
          <CalendarClock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          {timelineDateHint(lang)}
        </p>
      </div>
    );
  }

  if (node.segment === "section") {
    const idx = node.sectionIndex ?? 0;
    const sec = (entry.sections ?? [])[idx];
    if (!sec) {
      return <p className="text-muted-foreground">{noContentMessage(lang)}</p>;
    }
    const sKw = [...kws, ...(sec.keywords ?? [])];
    const su = sec.urdu?.trim();
    const se = sec.english?.trim();
    if (ur && su) {
      return (
        <div className={cn("space-y-4", className)}>
          <p
            dir="rtl"
            lang="ur"
            className="font-urdu text-right text-lg leading-[2] text-foreground/95"
          >
            <KeywordHighlight text={su} terms={sKw} />
          </p>
          {se ? (
            <FallbackLine label="English (reference)">
              <p dir="ltr" lang="en" className="text-sm text-muted-foreground leading-relaxed">
                <KeywordHighlight text={se} terms={sKw} />
              </p>
            </FallbackLine>
          ) : null}
        </div>
      );
    }
    if (lang === "english" && se) {
      return (
        <div className={cn("space-y-4", className)}>
          <p dir="ltr" lang="en" className="text-foreground/95 leading-relaxed">
            <KeywordHighlight text={se} terms={sKw} />
          </p>
          {su ? (
            <FallbackLine label="اردو (حوالہ)">
              <p
                dir="rtl"
                lang="ur"
                className="font-urdu text-right text-base leading-[2] text-muted-foreground"
              >
                <KeywordHighlight text={su} terms={sKw} />
              </p>
            </FallbackLine>
          ) : null}
        </div>
      );
    }
    if (su || se) {
      return (
        <div className={cn("space-y-4", className)}>
          {su ? (
            <p
              dir="rtl"
              lang="ur"
              className="font-urdu text-right text-lg leading-[2] text-foreground/95"
            >
              <KeywordHighlight text={su} terms={sKw} />
            </p>
          ) : null}
          {se ? (
            <p dir="ltr" lang="en" className="text-muted-foreground leading-relaxed">
              <KeywordHighlight text={se} terms={sKw} />
            </p>
          ) : null}
        </div>
      );
    }
    return <p className="text-muted-foreground">{noContentMessage(lang)}</p>;
  }

  return null;
}
