"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Columns2,
  Download,
  FileWarning,
  Keyboard,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RotateCcw,
  Square,
} from "lucide-react";
import { Document, Page, pdfjs } from "react-pdf";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/layout/Container";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useTranslationLanguage } from "@/contexts/TranslationContext";
import { cn } from "@/lib/utils";
import type { TareekhBookBilingual } from "@/types/tareekh-book";

/** Matches `data/history/tareekh-ul-khulafa/index.json` title — fallback if props omit title */
const FALLBACK_BOOK_TITLE: TareekhBookBilingual = {
  urdu: "تاریخ الخلفاء",
  english: "Tareekh al-Khulafa",
};

const PDF_URL = "/api/history/tareekh-original-pdf";
const STORAGE_PAGE_KEY = "tareekh-original-pdf-page";
const STORAGE_SPREAD_KEY = "tareekh-pdf-spread";
const SPREAD_GAP_PX = 14;
/** Tailwind `lg` — below this width, force single-page view (spread stays off regardless of preference). */
const SPREAD_LAYOUT_MEDIA = "(min-width: 1024px)";
/** Typical portrait PDF height/width (Letter ~792×612 pt); used to cap solo-page width so height fits viewport */
const PDF_PAGE_H_OVER_W = 792 / 612;

/**
 * Cover-first spread: page 1 alone (cover), then pairs [2,3], [4,5], …
 * Trailing inner page (if any) shows alone like the cover.
 */
function spreadPairForPage(p: number, numPages: number): { left: number; right: number | null } {
  if (p <= 1) {
    return { left: 1, right: null };
  }
  const left = p % 2 === 0 ? p : p - 1;
  const right = left + 1 <= numPages ? left + 1 : null;
  return { left, right };
}

function nextAnchorAfterSpread(p: number, numPages: number): number {
  const { left, right } = spreadPairForPage(p, numPages);
  if (left === 1 && right === null) {
    return numPages >= 2 ? 2 : 1;
  }
  const currentRight = right ?? left;
  if (currentRight >= numPages) {
    return p;
  }
  return Math.min(numPages, left + 2);
}

function prevAnchorAfterSpread(p: number, numPages: number): number {
  const { left } = spreadPairForPage(p, numPages);
  if (left <= 2) return 1;
  return left - 2;
}

function lastSpreadAnchor(numPages: number): number {
  if (numPages <= 1) return 1;
  if (numPages === 2) return 2;
  if (numPages % 2 === 1) {
    return numPages - 1;
  }
  return numPages;
}

function canAdvanceSpread(p: number, numPages: number): boolean {
  return nextAnchorAfterSpread(p, numPages) !== p;
}
const MIN_ZOOM = 0.65;
const MAX_ZOOM = 2.35;
const ZOOM_STEP = 0.12;

if (typeof window !== "undefined") {
  pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
}

import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

function useKeyboardNav(
  enabled: boolean,
  handlers: {
    prev: () => void;
    next: () => void;
    zoomIn: () => void;
    zoomOut: () => void;
    first: () => void;
    last: () => void;
  }
) {
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;

      switch (e.key) {
        case "ArrowRight":
        case "PageDown":
          e.preventDefault();
          handlers.next();
          break;
        case "ArrowLeft":
        case "PageUp":
          e.preventDefault();
          handlers.prev();
          break;
        case "ArrowDown":
          if (!e.shiftKey) {
            e.preventDefault();
            handlers.next();
          }
          break;
        case "ArrowUp":
          if (!e.shiftKey) {
            e.preventDefault();
            handlers.prev();
          }
          break;
        case "Home":
          e.preventDefault();
          handlers.first();
          break;
        case "End":
          e.preventDefault();
          handlers.last();
          break;
        case "+":
        case "=":
          if (e.ctrlKey || e.metaKey) return;
          e.preventDefault();
          handlers.zoomIn();
          break;
        case "-":
        case "_":
          if (e.ctrlKey || e.metaKey) return;
          e.preventDefault();
          handlers.zoomOut();
          break;
        default:
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enabled, handlers]);
}

function TareekhOriginalPdfViewerInner({
  embedded = false,
  hideChapterNav = false,
  bookTitle: bookTitleProp,
}: {
  embedded?: boolean;
  /** Hide “chapter list” link (e.g. `/history` is PDF-only) */
  hideChapterNav?: boolean;
  /** From structured index — canonical bilingual title */
  bookTitle?: TareekhBookBilingual;
}) {
  const { language } = useTranslationLanguage();
  const titleId = useId();
  const pageAnnounceId = useId();
  const viewerRef = useRef<HTMLDivElement>(null);
  const pageInputRef = useRef<HTMLInputElement>(null);

  const [numPages, setNumPages] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [baseWidth, setBaseWidth] = useState(880);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pageJump, setPageJump] = useState("1");
  const [fs, setFs] = useState(false);
  const [docReady, setDocReady] = useState(false);
  const [spreadMode, setSpreadMode] = useState(true);
  const [viewportInnerHeight, setViewportInnerHeight] = useState(900);
  const [layoutAllowsSpread, setLayoutAllowsSpread] = useState(() =>
    typeof window !== "undefined" && window.matchMedia(SPREAD_LAYOUT_MEDIA).matches
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia(SPREAD_LAYOUT_MEDIA);
    let tid: ReturnType<typeof setTimeout> | undefined;
    const applyDebounced = () => {
      clearTimeout(tid);
      tid = setTimeout(() => setLayoutAllowsSpread(mq.matches), 90);
    };
    mq.addEventListener("change", applyDebounced);
    window.addEventListener("resize", applyDebounced);
    window.addEventListener("orientationchange", applyDebounced);
    return () => {
      clearTimeout(tid);
      mq.removeEventListener("change", applyDebounced);
      window.removeEventListener("resize", applyDebounced);
      window.removeEventListener("orientationchange", applyDebounced);
    };
  }, []);

  useEffect(() => {
    try {
      const r = sessionStorage.getItem(STORAGE_SPREAD_KEY);
      if (r === "0") setSpreadMode(false);
      else if (r === "1") setSpreadMode(true);
    } catch {
      /* ignore */
    }
  }, []);

  const toggleSpreadMode = useCallback(() => {
    setSpreadMode((s) => {
      const next = !s;
      try {
        sessionStorage.setItem(STORAGE_SPREAD_KEY, next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const resize = () => {
      if (typeof window === "undefined") return;
      const pad = 48;
      const max = Math.min(960, window.innerWidth - pad);
      setBaseWidth(Math.max(280, max));
      setViewportInnerHeight(window.innerHeight);
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  useEffect(() => {
    const onFs = () => setFs(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  useEffect(() => {
    setPageJump(String(page));
  }, [page]);

  const effectiveWidth = Math.round(baseWidth * zoom);

  const spreadPair =
    numPages != null && page >= 1 ? spreadPairForPage(page, numPages) : { left: 1, right: null as number | null };

  /** User preference + wide viewport — navigation & layout follow this */
  const spreadActive = Boolean(spreadMode && layoutAllowsSpread);

  const spreadPageWidth =
    spreadActive && numPages != null && numPages > 1
      ? Math.max(130, Math.floor((effectiveWidth - SPREAD_GAP_PX) / 2))
      : effectiveWidth;

  const showSpread =
    Boolean(spreadActive && numPages != null && numPages > 1 && spreadPair.right != null);

  /** Single-page views: limit width from viewport height; scale cap with zoom so zoom still enlarges (may scroll). */
  const viewerChromeReservePx = embedded ? 260 : 300;
  const maxPageCanvasHeight = Math.max(240, viewportInnerHeight - viewerChromeReservePx);
  const maxSoloWidthFromHeight = Math.floor(maxPageCanvasHeight / PDF_PAGE_H_OVER_W);
  const soloPageWidth = Math.min(effectiveWidth, Math.max(200, Math.floor(maxSoloWidthFromHeight * zoom)));

  const onDocLoad = useCallback((pdf: { numPages: number }) => {
    const n = pdf.numPages;
    setNumPages(n);
    setLoadError(null);
    setDocReady(true);
    try {
      const raw = sessionStorage.getItem(STORAGE_PAGE_KEY);
      const saved = raw ? parseInt(raw, 10) : NaN;
      if (!Number.isNaN(saved) && saved >= 1 && saved <= n) {
        setPage(saved);
      } else {
        setPage(1);
      }
    } catch {
      setPage(1);
    }
  }, []);

  const onDocError = useCallback((err: Error) => {
    console.error(err);
    setLoadError(err.message || "Failed to load PDF");
    setNumPages(null);
    setDocReady(false);
  }, []);

  useEffect(() => {
    if (!numPages || page < 1) return;
    try {
      sessionStorage.setItem(STORAGE_PAGE_KEY, String(page));
    } catch {
      /* ignore */
    }
  }, [page, numPages]);

  const goPrev = useCallback(() => {
    if (!numPages) return;
    if (spreadActive) {
      setPage((p) => prevAnchorAfterSpread(p, numPages));
    } else {
      setPage((p) => Math.max(1, p - 1));
    }
  }, [numPages, spreadActive]);

  const goNext = useCallback(() => {
    if (!numPages) return;
    if (spreadActive) {
      setPage((p) => nextAnchorAfterSpread(p, numPages));
    } else {
      setPage((p) => Math.min(numPages, p + 1));
    }
  }, [numPages, spreadActive]);

  const goFirst = useCallback(() => setPage(1), []);

  const goLast = useCallback(() => {
    if (!numPages) return;
    if (spreadActive) {
      setPage(lastSpreadAnchor(numPages));
    } else {
      setPage(numPages);
    }
  }, [numPages, spreadActive]);
  const zoomIn = useCallback(() => setZoom((z) => Math.min(MAX_ZOOM, Math.round((z + ZOOM_STEP) * 100) / 100)), []);
  const zoomOut = useCallback(() => setZoom((z) => Math.max(MIN_ZOOM, Math.round((z - ZOOM_STEP) * 100) / 100)), []);
  const zoomFit = useCallback(() => setZoom(1), []);

  const handlers = useMemo(
    () => ({
      prev: goPrev,
      next: goNext,
      zoomIn,
      zoomOut,
      first: goFirst,
      last: goLast,
    }),
    [goPrev, goNext, zoomIn, zoomOut, goFirst, goLast]
  );

  const prevDisabled =
    !numPages ||
    (spreadActive ? spreadPairForPage(page, numPages).left <= 1 : page <= 1);

  const nextDisabled =
    !numPages ||
    (spreadActive ? !canAdvanceSpread(page, numPages) : page >= (numPages ?? 0));

  useKeyboardNav(Boolean(docReady && numPages && !loadError), handlers);

  const submitJump = useCallback(() => {
    if (!numPages) return;
    const n = parseInt(pageJump.trim(), 10);
    if (Number.isNaN(n)) return;
    const clamped = Math.min(numPages, Math.max(1, n));
    setPage(clamped);
    pageInputRef.current?.blur();
  }, [numPages, pageJump]);

  const toggleFullscreen = useCallback(async () => {
    const el = viewerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) await el.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      /* ignore */
    }
  }, []);

  const resolvedTitle = bookTitleProp ?? FALLBACK_BOOK_TITLE;
  const headingPrimary = language === "urdu" ? resolvedTitle.urdu : resolvedTitle.english;
  const headingSecondary = language === "urdu" ? resolvedTitle.english : resolvedTitle.urdu;
  const showSecondaryHeading =
    headingSecondary.trim().length > 0 &&
    headingPrimary.trim().toLowerCase() !== headingSecondary.trim().toLowerCase();

  const labels = useMemo(
    () => ({
      back: language === "urdu" ? "↑ ابواب کی فہرست (اوپر)" : "↑ Chapter list (above)",
      page: language === "urdu" ? "صفحہ" : "Page",
      of: language === "urdu" ? "از" : "of",
      zoom: language === "urdu" ? "زوم" : "Zoom",
      zoomPct: language === "urdu" ? "سائز" : "Size",
      fit: language === "urdu" ? "موزوں سائز" : "Fit width",
      prev: language === "urdu" ? "پچھلا" : "Prev",
      next: language === "urdu" ? "اگلا" : "Next",
      jump: language === "urdu" ? "جائیں" : "Go",
      jumpPlaceholder: language === "urdu" ? "صفحہ #" : "Page #",
      scrub: language === "urdu" ? "تیزی سے صفحہ" : "Quick scrub",
      download: language === "urdu" ? "ڈاؤن لوڈ" : "Download",
      fullscreen: language === "urdu" ? "پوری سکرین" : "Fullscreen",
      exitFs: language === "urdu" ? "چھوٹی سکرین" : "Exit fullscreen",
      shortcuts: language === "urdu" ? "شارٹ کٹس" : "Shortcuts",
      loading: language === "urdu" ? "کتاب لوڈ ہو رہی ہے…" : "Opening book…",
      missing:
        language === "urdu"
          ? "کتاب لوڈ نہیں ہو سکی۔ بعد میں دوبارہ کوشش کریں۔"
          : "Unable to load this book. Please try again later.",
      announce: (p: number, total: number | null) =>
        language === "urdu"
          ? `صفحہ ${p}${total != null ? ` از ${total}` : ""}`
          : `Page ${p}${total != null ? ` of ${total}` : ""}`,
      announceSpread: (left: number, right: number, total: number) =>
        language === "urdu"
          ? `صفحات ${left} تا ${right} از ${total}`
          : `Pages ${left}–${right} of ${total}`,
      spreadOn: language === "urdu" ? "دو صفحات (کتاب)" : "Spread (two pages)",
      spreadOff: language === "urdu" ? "ایک صفحہ" : "Single page",
      shortcutLines:
        language === "urdu"
          ? [
              "← / → یا Page Up / Down — پچھلا / اگلا (دو صفحات پر ایک اسپریڈ)",
              "Home / End — پہلا / آخری اسپریڈ",
              "+ / − — زوم",
              "ٹول بار کا دو صفحات / ایک صفحہ بٹن — منظر بدلیں",
            ]
          : [
              "← / → or Page Up / Down — previous / next spread (two-page mode)",
              "Home / End — first / last spread",
              "+ / − — zoom in / out",
              "Spread / single toolbar button — change layout",
            ],
    }),
    [language]
  );

  const pct = Math.round(zoom * 100);

  return (
    <div className={cn("min-h-[70vh] pb-24 md:pb-12", embedded && "pb-16")}>
      <Container maxWidth="6xl" className={embedded ? "py-4 sm:py-6" : "py-6 sm:py-10"}>
        <header
          className={cn(
            "relative mb-8 overflow-hidden rounded-2xl border border-primary/15 bg-gradient-to-br from-primary/[0.06] via-transparent to-transparent px-5 py-8 dark:border-white/10 dark:from-primary/[0.09] sm:px-8",
            embedded && "mb-6 py-6 sm:py-7"
          )}
        >
          <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-primary/10 blur-3xl" aria-hidden />
          {!hideChapterNav && (
            <Link href="/history#tareekh-chapters" className="relative mb-4 inline-flex text-sm font-medium text-primary hover:underline">
              {labels.back}
            </Link>
          )}
          <h1
            id={titleId}
            className="relative text-balance text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl"
            dir={language === "urdu" ? "rtl" : "ltr"}
          >
            {headingPrimary}
          </h1>
          {showSecondaryHeading ? (
            <p
              className="relative mt-3 max-w-3xl text-base leading-snug text-muted-foreground sm:text-lg"
              dir={language === "urdu" ? "ltr" : "rtl"}
              lang={language === "urdu" ? "en" : "ur"}
            >
              {headingSecondary}
            </p>
          ) : null}
        </header>

        {loadError && (
          <div
            className="mb-6 flex gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-950 dark:text-amber-100"
            role="alert"
          >
            <FileWarning className="h-5 w-5 shrink-0" aria-hidden />
            <p className="font-medium leading-relaxed">{labels.missing}</p>
          </div>
        )}

        <div aria-live="polite" aria-atomic className="sr-only" id={pageAnnounceId}>
          {numPages
            ? spreadActive && numPages > 1 && spreadPair.right != null
              ? labels.announceSpread(spreadPair.left, spreadPair.right, numPages)
              : spreadActive && numPages > 1 && spreadPair.right == null
                ? labels.announce(spreadPair.left, numPages)
                : labels.announce(page, numPages)
            : ""}
        </div>

        {/* Toolbar */}
        <div
          className={cn(
            "z-40 mb-4 flex flex-col gap-4 rounded-2xl border border-border/70 bg-background/95 p-3 shadow-lg backdrop-blur-md dark:border-white/10 md:sticky md:top-20",
            "supports-[padding:max(0px)]:pb-[max(0.75rem,env(safe-area-inset-bottom))]"
          )}
          role="toolbar"
          aria-labelledby={titleId}
        >
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm" className="min-h-10 min-w-10 sm:min-h-9" onClick={goPrev} disabled={prevDisabled} aria-label={labels.prev}>
                <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden />
                <span className="hidden sm:inline">{labels.prev}</span>
              </Button>
              <div className="flex min-w-0 flex-1 items-center justify-center gap-2 px-1 sm:min-w-[12rem]">
                <span className="whitespace-nowrap text-center text-sm font-medium tabular-nums text-foreground">
                  {spreadActive && numPages != null && numPages > 1 && spreadPair.right != null ? (
                    <>
                      {labels.page}{" "}
                      <span className="text-primary">
                        {spreadPair.left}–{spreadPair.right}
                      </span>
                      {" "}
                      {labels.of} {numPages}
                    </>
                  ) : (
                    <>
                      {labels.page} <span className="text-primary">{page}</span>
                      {numPages != null ? (
                        <>
                          {" "}
                          {labels.of} {numPages}
                        </>
                      ) : null}
                    </>
                  )}
                </span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-10 min-w-10 sm:min-h-9"
                onClick={goNext}
                disabled={nextDisabled}
                aria-label={labels.next}
              >
                <span className="hidden sm:inline">{labels.next}</span>
                <ChevronRight className="h-4 w-4 shrink-0" aria-hidden />
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2 lg:justify-end">
              <div className="flex items-center gap-1.5">
                <span className="hidden text-xs text-muted-foreground sm:inline">{labels.zoomPct}</span>
                <Button type="button" variant="ghost" size="icon" className="h-9 w-9 shrink-0" onClick={zoomOut} disabled={zoom <= MIN_ZOOM} aria-label={language === "urdu" ? "چھوٹا" : "Zoom out"}>
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="min-w-[3rem] text-center text-xs tabular-nums text-muted-foreground">{pct}%</span>
                <Button type="button" variant="ghost" size="icon" className="h-9 w-9 shrink-0" onClick={zoomIn} disabled={zoom >= MAX_ZOOM} aria-label={language === "urdu" ? "بڑا" : "Zoom in"}>
                  <Plus className="h-4 w-4" />
                </Button>
                <Button type="button" variant="secondary" size="sm" className="hidden sm:inline-flex" onClick={zoomFit}>
                  {labels.fit}
                </Button>
              </div>

              <Separator orientation="vertical" className="hidden h-8 lg:block" />

              <div className="flex flex-wrap items-center gap-2">
                <Input
                  ref={pageInputRef}
                  type="text"
                  inputMode="numeric"
                  className={cn("h-9 w-[4.5rem] font-mono text-center tabular-nums", language === "urdu" && "font-urdu")}
                  aria-label={labels.jumpPlaceholder}
                  value={pageJump}
                  onChange={(e) => setPageJump(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && submitJump()}
                  onBlur={() => {
                    if (!numPages) return;
                    const n = parseInt(pageJump.trim(), 10);
                    if (Number.isNaN(n)) setPageJump(String(page));
                  }}
                />
                <Button type="button" variant="outline" size="sm" onClick={submitJump} disabled={!numPages}>
                  {labels.jump}
                </Button>

                <Button type="button" variant="outline" size="icon" className="shrink-0" onClick={toggleFullscreen} aria-label={fs ? labels.exitFs : labels.fullscreen}>
                  {fs ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                </Button>

                <Button type="button" variant="outline" size="icon" className="shrink-0 sm:hidden" onClick={zoomFit} aria-label={labels.fit}>
                  <RotateCcw className="h-4 w-4" />
                </Button>

                <Button
                  type="button"
                  variant={spreadMode ? "secondary" : "outline"}
                  size="icon"
                  className="hidden shrink-0 lg:inline-flex"
                  onClick={toggleSpreadMode}
                  aria-pressed={spreadMode}
                  aria-label={spreadMode ? labels.spreadOff : labels.spreadOn}
                  title={spreadMode ? labels.spreadOff : labels.spreadOn}
                >
                  {spreadMode ? <Columns2 className="h-4 w-4" aria-hidden /> : <Square className="h-4 w-4" aria-hidden />}
                </Button>

                <a href={PDF_URL} download="tareekh-ul-khulafa.pdf" target="_blank" rel="noopener noreferrer">
                  <Button type="button" variant="outline" size="sm" className="gap-1.5">
                    <Download className="h-4 w-4" aria-hidden />
                    <span className="hidden sm:inline">{labels.download}</span>
                  </Button>
                </a>

                <Dialog>
                  <DialogTrigger asChild>
                    <Button type="button" variant="ghost" size="icon" className="shrink-0" aria-label={labels.shortcuts}>
                      <Keyboard className="h-4 w-4" />
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-md" dir={language === "urdu" ? "rtl" : "ltr"}>
                    <DialogHeader>
                      <DialogTitle>{labels.shortcuts}</DialogTitle>
                    </DialogHeader>
                    <ul className="list-inside list-disc space-y-2 text-sm text-muted-foreground">
                      {labels.shortcutLines.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </div>

          {numPages != null && numPages > 1 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-wide text-muted-foreground">
                <span>{labels.scrub}</span>
                <span className="tabular-nums">
                  {spreadActive && spreadPair.right != null ? `${spreadPair.left}–${spreadPair.right}` : page} / {numPages}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={numPages}
                step={1}
                value={page}
                onChange={(e) => setPage(Number(e.target.value))}
                className={cn(
                  "h-2 w-full cursor-pointer appearance-none rounded-full bg-muted accent-primary",
                  "[&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:shadow-md",
                  "[&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-primary"
                )}
                aria-valuetext={
                  spreadActive && spreadPair.right != null
                    ? labels.announceSpread(spreadPair.left, spreadPair.right, numPages)
                    : labels.announce(page, numPages)
                }
              />
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary/70 transition-[width] duration-200 ease-out"
                  style={{ width: `${(page / numPages) * 100}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Viewer */}
        <div ref={viewerRef} className="rounded-2xl border border-border/50 bg-muted/25 dark:border-white/10 dark:bg-muted/20">
          <div className="flex justify-center overflow-x-auto overflow-y-visible p-2 sm:p-4 md:p-6">
            <Document
              file={PDF_URL}
              loading={
                <div className="flex min-h-[65vh] w-full max-w-4xl flex-col items-center justify-center gap-4 px-4 py-12">
                  <Skeleton className="h-[70vh] w-full max-w-3xl rounded-lg" />
                  <p className="text-sm text-muted-foreground">{labels.loading}</p>
                </div>
              }
              onLoadSuccess={onDocLoad}
              onLoadError={onDocError}
              className="flex flex-col items-center"
            >
              {!loadError &&
                (showSpread ? (
                  <div
                    className="flex max-w-none flex-row items-start justify-center"
                    style={{ gap: SPREAD_GAP_PX }}
                  >
                    <Page
                      key={`l-${spreadPair.left}`}
                      pageNumber={spreadPair.left}
                      width={spreadPageWidth}
                      renderTextLayer
                      renderAnnotationLayer
                      className="shadow-[0_8px_40px_-12px_rgba(0,0,0,0.35)] ring-1 ring-black/5 dark:ring-white/10"
                      loading={
                        <div className="flex min-h-[50vh] items-center justify-center">
                          <Skeleton className="h-[62vh] rounded-lg" style={{ width: spreadPageWidth }} />
                        </div>
                      }
                    />
                    <Page
                      key={`r-${spreadPair.right}`}
                      pageNumber={spreadPair.right!}
                      width={spreadPageWidth}
                      renderTextLayer
                      renderAnnotationLayer
                      className="shadow-[0_8px_40px_-12px_rgba(0,0,0,0.35)] ring-1 ring-black/5 dark:ring-white/10"
                      loading={
                        <div className="flex min-h-[50vh] items-center justify-center">
                          <Skeleton className="h-[62vh] rounded-lg" style={{ width: spreadPageWidth }} />
                        </div>
                      }
                    />
                  </div>
                ) : (
                  <Page
                    key={spreadActive && numPages != null && numPages > 1 ? `solo-${spreadPair.left}` : page}
                    pageNumber={spreadActive && numPages != null && numPages > 1 ? spreadPair.left : page}
                    width={soloPageWidth}
                    renderTextLayer
                    renderAnnotationLayer
                    className="shadow-[0_8px_40px_-12px_rgba(0,0,0,0.35)] ring-1 ring-black/5 dark:ring-white/10"
                    loading={
                      <div className="flex min-h-[36vh] items-center justify-center px-2">
                        <Skeleton
                          className="rounded-lg"
                          style={{
                            width: soloPageWidth,
                            maxWidth: "100%",
                            height: Math.min(Math.round(soloPageWidth * PDF_PAGE_H_OVER_W), Math.round(maxPageCanvasHeight * zoom)),
                          }}
                        />
                      </div>
                    }
                  />
                ))}
            </Document>
          </div>
        </div>
      </Container>
    </div>
  );
}

export function TareekhOriginalPdfViewer({
  embedded = false,
  hideChapterNav = false,
  bookTitle,
}: {
  embedded?: boolean;
  hideChapterNav?: boolean;
  bookTitle?: TareekhBookBilingual;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) {
    return (
      <Container maxWidth="6xl" className={embedded ? "py-8" : "py-16"}>
        <Skeleton className="mx-auto mb-6 h-10 w-64 rounded-lg" />
        <Skeleton className="mx-auto h-[70vh] w-full max-w-4xl rounded-2xl" />
      </Container>
    );
  }
  return (
    <TareekhOriginalPdfViewerInner embedded={embedded} hideChapterNav={hideChapterNav} bookTitle={bookTitle} />
  );
}
