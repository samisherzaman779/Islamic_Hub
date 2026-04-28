"use client";

import { Suspense, useEffect, useState, useMemo, type Dispatch, type SetStateAction } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  BookMarked,
  ChevronLeft,
  ChevronRight,
  Clock,
  ImageIcon,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { PostureIcon, getPhaseLabel } from "@/components/ibadat/PostureIcon";
import { HadithVoicePlayer } from "@/components/audio/HadithVoicePlayer";
import { useTranslationLanguage } from "@/contexts/TranslationContext";
import {
  resolveRakatItems,
  getTashahhudFullItems,
  type NamazDisplayItem,
} from "@/lib/ibadat/namaz-utils";
import { Container } from "@/components/layout/Container";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { getPrayerWindows } from "@/lib/ibadat/prayer-times-info";
import {
  NAMAZ_FIQH_STORAGE_KEY,
  normalizeFiqhParam,
  type FiqhSchool,
} from "@/lib/ibadat/fiqh";
import {
  getRakatSubtitle,
  RAKAT_DURATION_HINT_EN,
  RAKAT_DURATION_HINT_UR,
} from "@/lib/ibadat/rakat-descriptions";

const NamazGuidePlayer = dynamic(
  () => import("@/components/ibadat/NamazGuidePlayer").then((m) => ({ default: m.NamazGuidePlayer })),
  { ssr: false, loading: () => <Skeleton className="h-96 w-full" /> }
);

interface NamazVisualData {
  prayers: Array<{
    id: string;
    name: string;
    nameUrdu: string;
    rakat: number;
    steps: Array<{
      step: number;
      title: string;
      arabic: string;
      urdu: string;
      english: string;
      image: string;
      audioType: "quran" | "tts";
      surah?: number;
      ayahRange?: [number, number];
    }>;
  }>;
}

interface NamazRakatSegment {
  order: number;
  type: "sunnah_muakkadah" | "fard" | "nafl" | "witr";
  count: number;
  labelEn: string;
  labelUr: string;
}

interface NamazRakatStructure {
  totalRakatsAtThisPrayerTime: number;
  guideCovers: "fard_only";
  guideExplanationEn: string;
  guideExplanationUr: string;
  segments: NamazRakatSegment[];
}

interface NamazData {
  shared: Record<string, { arabic: string; urdu: string; english: string; transliteration?: string }>;
  prayers: Array<{
    id: string;
    name: string;
    nameUrdu: string;
    nameEnglish: string;
    rakat: number;
    madhab?: string;
    rakatStructure?: NamazRakatStructure;
    rakats: Array<{
      rakatNumber: number;
      phases: Array<{
        phase: string;
        items?: string[];
        count?: number;
        jalsaItem?: string;
      }>;
      tashahhud?: "short" | "full";
    }>;
    salam: { items: string[] };
  }>;
}

function segmentBadgeClass(type: NamazRakatSegment["type"]): string {
  switch (type) {
    case "fard":
      return "bg-primary/15 text-primary border-primary/30";
    case "sunnah_muakkadah":
      return "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/30";
    case "nafl":
      return "bg-muted text-muted-foreground border-border";
    case "witr":
      return "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/30";
    default:
      return "";
  }
}

function segmentTypeShort(
  type: NamazRakatSegment["type"],
  lang: "ur" | "en",
  fiqh: FiqhSchool = "hanafi"
): string {
  if (fiqh === "jafari" && type === "nafl") {
    return lang === "ur" ? "مستحب" : "Mustahab";
  }
  if (lang === "ur") {
    if (type === "fard") return "فرض";
    if (type === "sunnah_muakkadah") return "سنت";
    if (type === "nafl") return "نفل";
    return "وتر";
  }
  if (type === "fard") return "Fard";
  if (type === "sunnah_muakkadah") return "Sunnah";
  if (type === "nafl") return "Nafl";
  return "Witr";
}

function schoolShortLabel(fiqh: FiqhSchool, lang: "ur" | "en"): string {
  if (fiqh === "jafari") return lang === "ur" ? "جعفری" : "Jaʿfari";
  return lang === "ur" ? "حنفی" : "Hanafi";
}

function NamazStepCard({
  item,
  phase,
  showTransliteration,
  translationLanguage,
  compact,
  stepIndex,
  totalSteps,
}: {
  item: NamazDisplayItem;
  phase: string;
  showTransliteration: boolean;
  translationLanguage: "urdu" | "english";
  compact?: boolean;
  stepIndex?: number;
  totalSteps?: number;
}) {
  const { label } = getPhaseLabel(phase);
  const showEnglish = translationLanguage === "english";
  const displayTranslation = showEnglish ? item.english : item.urdu;

  return (
    <Card className="overflow-hidden rounded-xl border shadow-sm">
      <CardContent className={cn("p-3 sm:p-5 space-y-3", compact && "p-2.5 sm:p-3")}>
        <div className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-2">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <PostureIcon phase={phase} className="shrink-0" />
              <Badge variant="secondary" className="text-xs">
                {label}
              </Badge>
              {stepIndex != null && totalSteps != null && (
                <span className="text-xs text-muted-foreground">
                  Step {stepIndex + 1} / {totalSteps}
                </span>
              )}
              {item.repeat != null && (
                <Badge variant="outline" className="text-xs">
                  Repeat {item.repeat}x
                </Badge>
              )}
            </div>
            {!item.isTakbirMove && item.arabic && (
              <HadithVoicePlayer
                arabic={item.arabic}
                translation={displayTranslation}
                lang={showEnglish ? "en" : "ur"}
                className="shrink-0 w-full sm:w-auto justify-start sm:justify-end"
              />
            )}
          </div>
          <div
            dir="rtl"
            lang="ar"
            className="font-arabic arabic-readable text-base sm:text-lg md:text-xl text-[var(--arabic)] leading-relaxed break-words"
          >
            {item.arabic}
          </div>
          {showTransliteration && item.transliteration && (
            <div className="text-sm text-muted-foreground">
              {item.transliteration}
            </div>
          )}
          <div
            dir={showEnglish ? "ltr" : "rtl"}
            lang={showEnglish ? "en" : "ur"}
            className={cn(
              "translation-readable text-muted-foreground text-sm",
              showEnglish && "italic"
            )}
          >
            {displayTranslation}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function NamazLearnerSection({
  prayers,
  shared,
  tashahhudFull,
  effectivePrayer,
  setActivePrayer,
  learnerStep,
  setLearnerStep,
  showTransliteration,
  translationLanguage,
  fiqh,
}: {
  prayers: NamazData["prayers"];
  shared: NamazData["shared"];
  tashahhudFull: ReturnType<typeof getTashahhudFullItems>;
  effectivePrayer: string;
  setActivePrayer: (id: string) => void;
  learnerStep: number;
  setLearnerStep: Dispatch<SetStateAction<number>>;
  showTransliteration: boolean;
  translationLanguage: "urdu" | "english";
  fiqh: FiqhSchool;
}) {
  const urMode = translationLanguage === "urdu";
  const langSeg = urMode ? "ur" : "en";

  return (
    <div className="space-y-3 min-w-0 -mx-1 sm:mx-0">
      <p className="text-xs sm:text-sm text-muted-foreground px-0.5">
        {urMode
          ? "اوپر نماز چنیں؛ پچھلا / اگلا سے ہر مرحلہ دیکھیں۔"
          : "Choose a prayer, then use Prev / Next for each posture."}
      </p>

      <Tabs
        value={effectivePrayer}
        onValueChange={(v) => {
          setActivePrayer(v);
          setLearnerStep(0);
        }}
        className="space-y-3 min-w-0"
      >
        <TabsList
          className={cn(
            "grid w-full h-auto min-h-0 gap-1.5 p-1.5 bg-muted/60 rounded-xl border border-border/50",
            "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5",
            "items-stretch"
          )}
        >
          {prayers.map((p) => {
            const st = p.rakatStructure;
            const ur = translationLanguage === "urdu";
            return (
              <TabsTrigger
                key={p.id}
                value={p.id}
                className={cn(
                  "w-full min-w-0 flex-col gap-0.5 justify-center py-2 px-1.5 sm:px-2 text-center rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-md data-[state=active]:ring-1 data-[state=active]:ring-primary/20"
                )}
              >
                <span className="text-xs sm:text-sm font-semibold leading-tight line-clamp-2">
                  {ur ? p.nameUrdu : p.name}
                </span>
                <span className="text-[10px] sm:text-xs leading-tight text-muted-foreground font-normal line-clamp-2">
                  {st
                    ? ur
                      ? `${p.rakat} فرض · کل ${st.totalRakatsAtThisPrayerTime}`
                      : `${p.rakat} Fard · ${st.totalRakatsAtThisPrayerTime} total`
                    : ur
                      ? `${p.rakat} رکعت`
                      : `${p.rakat} rakat`}
                </span>
              </TabsTrigger>
            );
          })}
        </TabsList>

        {prayers.map((prayer) => {
          const allItems: NamazDisplayItem[] = [];
          prayer.rakats.forEach((r) => {
            const items = resolveRakatItems(
              r,
              shared,
              shared.tashahhud_short,
              tashahhudFull
            );
            allItems.push(...items);
          });
          if (prayer.salam?.items) {
            for (const key of prayer.salam.items) {
              const item = shared[key];
              if (item) {
                allItems.push({ phase: "salam", ...item });
              }
            }
          }

          const currentLearnerItem = allItems[learnerStep];
          const rs = prayer.rakatStructure;

          return (
            <TabsContent key={prayer.id} value={prayer.id} className="mt-3 space-y-3">
              {rs && (
                <Card className="border border-primary/25 bg-primary/[0.04] rounded-xl shadow-sm">
                  <CardContent className="p-3 sm:p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold leading-snug">
                        {urMode
                          ? `${prayer.nameUrdu} · کل ${rs.totalRakatsAtThisPrayerTime} رکعت (${schoolShortLabel(fiqh, "ur")})`
                          : `${prayer.name} · ${rs.totalRakatsAtThisPrayerTime} rakat (${schoolShortLabel(fiqh, "en")})`}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {rs.segments.map((seg) => (
                        <Badge
                          key={seg.order}
                          variant="outline"
                          className={cn(
                            "text-[11px] font-medium py-0.5",
                            segmentBadgeClass(seg.type)
                          )}
                        >
                          {seg.order}. {seg.count}{" "}
                          {segmentTypeShort(seg.type, urMode ? "ur" : "en", fiqh)}
                        </Badge>
                      ))}
                    </div>
                    <details className="group rounded-lg border border-border/60 bg-background/40 text-sm">
                      <summary className="cursor-pointer list-none px-2.5 py-2 font-medium text-foreground flex items-center gap-2 [&::-webkit-details-marker]:hidden">
                        <span className="text-muted-foreground group-open:rotate-90 transition-transform">▸</span>
                        {urMode ? "قطار کی وضاحت" : "About this breakdown"}
                      </summary>
                      <ul className="px-2.5 pb-2.5 space-y-1.5 text-xs sm:text-sm text-muted-foreground border-t border-border/40 pt-2">
                        {rs.segments.map((seg) => (
                          <li key={seg.order} className="flex gap-2">
                            <span className="text-muted-foreground/80 font-mono shrink-0">{seg.order}.</span>
                            <span>
                              <span className="font-medium text-foreground/90">
                                {seg.count}{" "}
                                {segmentTypeShort(seg.type, urMode ? "ur" : "en", fiqh)}
                              </span>
                              {" — "}
                              {urMode ? seg.labelUr : seg.labelEn}
                            </span>
                          </li>
                        ))}
                      </ul>
                      <p className="px-2.5 pb-2.5 text-xs text-muted-foreground leading-relaxed border-t border-border/40 pt-2">
                        {urMode ? rs.guideExplanationUr : rs.guideExplanationEn}
                      </p>
                    </details>
                  </CardContent>
                </Card>
              )}

              <div className="space-y-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-sm text-muted-foreground font-medium">
                    Step {learnerStep + 1} of {allItems.length}
                  </span>
                  <div className="flex gap-2 w-full sm:w-auto">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 sm:flex-initial min-h-[44px] sm:min-h-0"
                      onClick={() => setLearnerStep((s) => Math.max(0, s - 1))}
                      disabled={learnerStep === 0}
                    >
                      <ChevronLeft className="h-4 w-4 sm:mr-1" />
                      Prev
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 sm:flex-initial min-h-[44px] sm:min-h-0"
                      onClick={() =>
                        setLearnerStep((s) => Math.min(allItems.length - 1, s + 1))
                      }
                      disabled={learnerStep >= allItems.length - 1}
                    >
                      Next
                      <ChevronRight className="h-4 w-4 sm:ml-1" />
                    </Button>
                  </div>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{
                      width: `${((learnerStep + 1) / allItems.length) * 100}%`,
                    }}
                  />
                </div>
                {currentLearnerItem && (
                  <NamazStepCard
                    item={currentLearnerItem}
                    phase={currentLearnerItem.phase}
                    showTransliteration={showTransliteration}
                    translationLanguage={translationLanguage}
                    stepIndex={learnerStep}
                    totalSteps={allItems.length}
                  />
                )}
              </div>
            </TabsContent>
          );
        })}
      </Tabs>
    </div>
  );
}

type ViewMode = "overview" | "visual" | "learner";

function NamazPageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [data, setData] = useState<NamazData | null>(null);
  const [visualData, setVisualData] = useState<NamazVisualData | null>(null);
  const [loading, setLoading] = useState(true);
  const [fiqh, setFiqh] = useState<FiqhSchool>("hanafi");
  const [fiqhHydrated, setFiqhHydrated] = useState(false);
  const [showTransliteration, setShowTransliteration] = useState(false);
  const [learnerStep, setLearnerStep] = useState(0);
  const [activePrayer, setActivePrayer] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("overview");
  const [headerHelpOpen, setHeaderHelpOpen] = useState(false);

  useEffect(() => {
    const urlRaw = searchParams.get("fiqh");
    if (urlRaw !== null) {
      setFiqh(normalizeFiqhParam(urlRaw));
    } else {
      try {
        const stored = localStorage.getItem(NAMAZ_FIQH_STORAGE_KEY);
        if (stored) setFiqh(normalizeFiqhParam(stored));
      } catch {
        /* noop */
      }
    }
    setFiqhHydrated(true);
  }, [searchParams]);

  function applyFiqh(next: FiqhSchool) {
    if (next === fiqh) return;
    setFiqh(next);
    try {
      localStorage.setItem(NAMAZ_FIQH_STORAGE_KEY, next);
    } catch {
      /* noop */
    }
    const params = new URLSearchParams(searchParams.toString());
    params.set("fiqh", next);
    const q = params.toString();
    router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
  }

  useEffect(() => {
    if (!fiqhHydrated) return;
    setLoading(true);
    fetch(`/api/ibadat/namaz?fiqh=${encodeURIComponent(fiqh)}`)
      .then((res) => res.json())
      .then((d: NamazData) => {
        setData(d);
        setLearnerStep(0);
        setActivePrayer((prev) => {
          const ids = d?.prayers?.map((p) => p.id) ?? [];
          if (prev && ids.includes(prev)) return prev;
          return d?.prayers?.[0]?.id ?? null;
        });
      })
      .finally(() => setLoading(false));
  }, [fiqh, fiqhHydrated]);

  useEffect(() => {
    if (viewMode !== "visual" || !fiqhHydrated) return;
    fetch(`/api/ibadat/namaz-visual?fiqh=${encodeURIComponent(fiqh)}`)
      .then((res) => res.json())
      .then(setVisualData)
      .catch(() => setVisualData(null));
  }, [viewMode, fiqh, fiqhHydrated]);

  useEffect(() => {
    if (viewMode === "learner") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [viewMode]);

  const prayers = data?.prayers ?? [];
  const shared = data?.shared ?? {};
  const effectivePrayer = activePrayer || prayers[0]?.id || "fajr";
  const tashahhudFull = useMemo(() => getTashahhudFullItems(shared), [shared]);
  const prayerWindows = useMemo(() => getPrayerWindows(fiqh), [fiqh]);
  const { language: translationLanguage } = useTranslationLanguage();
  const pageLoading = !fiqhHydrated || loading;

  if (pageLoading) {
    return (
      <Container maxWidth="full" className="mx-auto max-w-6xl py-6 sm:py-10 pb-16 sm:pb-10">
        <Skeleton className="h-8 w-48 mb-4" />
        <Skeleton className="h-64 w-full" />
      </Container>
    );
  }

  return (
    <Container maxWidth="full" className="mx-auto max-w-6xl py-4 sm:py-6 pb-16 sm:pb-10 min-w-0 xl:max-w-7xl">
      {/* Header — compact */}
      <header className="mb-2 sm:mb-3 space-y-2">
        <div className="flex items-start gap-1.5 sm:gap-2 min-w-0">
          <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 -ml-0.5" asChild>
            <Link href="/ibadat" aria-label="Back to Ibadat">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div className="min-w-0 flex-1 rounded-lg border border-primary/10 bg-gradient-to-br from-primary/[0.03] to-transparent px-2.5 py-2 sm:px-3 sm:py-2.5 dark:border-white/[0.08] dark:from-primary/[0.05]">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1 space-y-1">
                <h1 className="text-base font-bold tracking-tight sm:text-xl md:text-2xl leading-tight">
                  {translationLanguage === "urdu" ? "نماز" : "Namaz"}
                </h1>
                <p
                  className="text-muted-foreground text-[11px] sm:text-xs leading-snug"
                  dir={translationLanguage === "urdu" ? "rtl" : "ltr"}
                  lang={translationLanguage === "urdu" ? "ur" : "en"}
                >
                  {translationLanguage === "urdu" ? (
                    fiqh === "jafari" ? (
                      <>
                        جعفری (امامی) فرض نمازیں — ترتیب و اذکار قرآن و سنت؛ تفصیلی احکام کے لیے مرجعِ
                        تقلید سے رجوع کریں۔
                      </>
                    ) : (
                      <>حنفی فرض نمازیں — ترتیب و اذکار: صحیح البخاری، صحیح مسلم۔</>
                    )
                  ) : fiqh === "jafari" ? (
                    <>
                      Jaʿfarī (Imāmī) fard prayers — order & adhkār from Qurʾān & Sunnah; follow your
                      marjaʿ for detailed rulings.
                    </>
                  ) : (
                    <>Hanafi fard prayers — order & adhkar (al-Bukhari, Muslim).</>
                  )}
                </p>
                {headerHelpOpen && (
                  <p
                    className="text-muted-foreground pt-2 border-t border-border/40 leading-snug text-[11px] sm:text-xs"
                    dir={translationLanguage === "urdu" ? "rtl" : "ltr"}
                    lang={translationLanguage === "urdu" ? "ur" : "en"}
                  >
                    {translationLanguage === "urdu" ? (
                      <>
                        <strong className="text-foreground">جائزہ:</strong> فرض رکعتوں کی تفصیل۔{" "}
                        <strong className="text-foreground">قدم بہ قدم:</strong> ایک ایک مرحلہ۔{" "}
                        <strong className="text-foreground">بصری:</strong> مختصر، تصاویر سمیت۔ اوقات کے لیے مقامی جدول یا ایپ۔
                      </>
                    ) : (
                      <>
                        <strong className="text-foreground">Overview:</strong> fard rakats in full.{" "}
                        <strong className="text-foreground">Learner:</strong> step-by-step.{" "}
                        <strong className="text-foreground">Visual:</strong> short, with images. Times: local timetable or app.
                      </>
                    )}
                  </p>
                )}
              </div>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className={cn(
                  "h-8 w-8 shrink-0 rounded-md border-border/60 bg-background/60",
                  headerHelpOpen && "bg-primary/10 border-primary/30 text-primary"
                )}
                aria-expanded={headerHelpOpen}
                aria-label={
                  translationLanguage === "urdu"
                    ? "صفحہ کیسے استعمال کریں"
                    : "How to use this page"
                }
                onClick={() => setHeaderHelpOpen((o) => !o)}
              >
                <Info className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden />
              </Button>
            </div>
          </div>
        </div>

        <div
          className={cn(
            "flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3",
            "rounded-lg border border-border/50 bg-muted/20 px-2.5 py-2 sm:px-3"
          )}
        >
          <span
            className="text-[11px] sm:text-xs text-muted-foreground shrink-0"
            dir={translationLanguage === "urdu" ? "rtl" : "ltr"}
          >
            {translationLanguage === "urdu" ? "مذہبی مکتب (فقہ)" : "School (fiqh)"}
          </span>
          <div
            className="inline-flex rounded-lg border border-border/60 bg-background/80 p-0.5 gap-0.5 self-stretch sm:self-auto"
            role="group"
            aria-label={translationLanguage === "urdu" ? "نماز کا مکتب" : "Prayer school"}
          >
            <Button
              type="button"
              variant={fiqh === "hanafi" ? "secondary" : "ghost"}
              size="sm"
              className="flex-1 sm:flex-initial min-h-[40px] px-2.5 text-[11px] sm:text-xs"
              onClick={() => applyFiqh("hanafi")}
            >
              {translationLanguage === "urdu" ? "حنفی" : "Hanafi"}
            </Button>
            <Button
              type="button"
              variant={fiqh === "jafari" ? "secondary" : "ghost"}
              size="sm"
              className="flex-1 sm:flex-initial min-h-[40px] px-2.5 text-[11px] sm:text-xs"
              onClick={() => applyFiqh("jafari")}
            >
              {translationLanguage === "urdu" ? "جعفری" : "Jaʿfarī"}
            </Button>
          </div>
        </div>

        <div
          className={cn(
            "grid w-full gap-2 sm:gap-2.5",
            "grid-cols-3",
            "sm:max-w-xl sm:ml-auto"
          )}
        >
          <Button
            variant={showTransliteration ? "secondary" : "outline"}
            size="sm"
            className="min-h-[44px] h-auto py-2.5 px-1.5 sm:px-3 text-[11px] sm:text-sm flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5"
            onClick={() => setShowTransliteration(!showTransliteration)}
          >
            {showTransliteration ? (
              <BookMarked className="h-4 w-4 shrink-0" />
            ) : (
              <BookOpen className="h-4 w-4 shrink-0" />
            )}
            <span className="leading-tight text-center">
              {translationLanguage === "urdu" ? "حرفی نقل" : "Transliteration"}
            </span>
          </Button>
          <Button
            variant={viewMode === "learner" ? "secondary" : "outline"}
            size="sm"
            className="min-h-[44px] h-auto py-2.5 px-1.5 sm:px-3 text-[11px] sm:text-sm flex flex-col sm:flex-row items-center justify-center gap-1"
            onClick={() => {
              setViewMode((m) => (m === "learner" ? "overview" : "learner"));
              setLearnerStep(0);
            }}
          >
            <span className="leading-tight text-center sm:hidden">
              {translationLanguage === "urdu" ? "قدم بہ قدم" : "Learner"}
            </span>
            <span className="leading-tight text-center hidden sm:inline">
              {translationLanguage === "urdu" ? "قدم بہ قدم موڈ" : "Learner mode"}
            </span>
          </Button>
          <Button
            variant={viewMode === "visual" ? "secondary" : "outline"}
            size="sm"
            className="min-h-[44px] h-auto py-2.5 px-1.5 sm:px-3 text-[11px] sm:text-sm flex flex-col sm:flex-row items-center justify-center gap-1"
            onClick={() =>
              setViewMode((m) => (m === "visual" ? "overview" : "visual"))
            }
          >
            <ImageIcon className="h-4 w-4 shrink-0" />
            <span className="leading-tight text-center sm:hidden">
              {translationLanguage === "urdu" ? "بصری" : "Guide"}
            </span>
            <span className="leading-tight text-center hidden sm:inline">
              {translationLanguage === "urdu" ? "بصری رہنمائی" : "Visual guide"}
            </span>
          </Button>
        </div>
      </header>

      {viewMode === "visual" ? (
        <div className="space-y-4 min-w-0 -mx-1 sm:mx-0">
          {fiqh === "jafari" && (
            <p
              className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed rounded-lg border border-dashed border-amber-500/40 bg-amber-500/5 px-3 py-2.5"
              dir={translationLanguage === "urdu" ? "rtl" : "ltr"}
              lang={translationLanguage === "urdu" ? "ur" : "en"}
            >
              {translationLanguage === "urdu"
                ? "بصری رہنمائی جعفری کے لیے الگ ہے: فجر میں دوسری فرض رکعت میں قنوت الگ مرحلہ ہے۔ دیگر نمازوں کے مراحل خلاصہ ہیں — تفصیل اور الفاظ کے لیے قدم بہ قدم موڈ اور مرجعِ تقلید سے تصدیق کریں۔"
                : "This visual guide uses a Jaʿfarī-specific flow: Fajr includes Qunūt as its own step before rukūʿ in the 2nd fard rakat. Other prayers are summarized; use Learner mode for full detail and confirm wording with your marjaʿ."}
            </p>
          )}
          {visualData?.prayers ? (
            <NamazGuidePlayer
              prayers={visualData.prayers}
              imageBasePath={
                fiqh === "jafari"
                  ? "/images/namaz/jafari"
                  : "/images/namaz/hanafi"
              }
            />
          ) : (
            <Skeleton className="h-96 w-full rounded-xl" />
          )}
        </div>
      ) : viewMode === "learner" ? (
        <NamazLearnerSection
          prayers={prayers}
          shared={shared}
          tashahhudFull={tashahhudFull}
          effectivePrayer={effectivePrayer}
          setActivePrayer={setActivePrayer}
          learnerStep={learnerStep}
          setLearnerStep={setLearnerStep}
          showTransliteration={showTransliteration}
          translationLanguage={translationLanguage}
          fiqh={fiqh}
        />
      ) : (
      <>
      <Card className="mb-3 sm:mb-4 border border-primary/20 bg-gradient-to-b from-muted/25 to-muted/5 shadow-sm rounded-xl dark:border-primary/25">
        <CardContent className="p-3 sm:p-4 space-y-3 min-w-0">
          <div className="flex items-start gap-2.5 sm:gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary ring-1 ring-primary/20">
              <Clock className="h-4 w-4" aria-hidden />
            </div>
            <div className="min-w-0 flex-1 space-y-0.5">
              <h2 className="text-sm sm:text-base font-semibold leading-snug tracking-tight">
                {translationLanguage === "urdu"
                  ? "اوقات و بنیادی معلومات"
                  : "Prayer times & basics"}
              </h2>
              <p className="text-[11px] sm:text-xs text-muted-foreground leading-snug">
                {translationLanguage === "urdu"
                  ? "نیچے خلاصہ تقریبی ہے؛ درست اوقات مقام و طریقے پر — جدول یا ایپ سے تصدیق کریں۔"
                  : "Summary times are approximate — confirm with your locality and method."}
              </p>
            </div>
          </div>

          <div
            className={cn(
              "grid gap-2",
              "grid-cols-1",
              "sm:grid-cols-2",
              "lg:grid-cols-5"
            )}
            role="list"
            aria-label={translationLanguage === "urdu" ? "نمازوں کے اوقات کا خلاصہ" : "Prayer time summaries"}
          >
            {prayerWindows.map((p) => (
              <div
                key={p.id}
                role="listitem"
                className={cn(
                  "rounded-lg border border-border/60 bg-card/70 shadow-sm dark:border-white/10 dark:bg-card/40",
                  "flex flex-col p-2.5 sm:p-3",
                  "min-w-0"
                )}
              >
                <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0 border-b border-border/40 pb-1.5 mb-1.5">
                  <span className="text-xs sm:text-sm font-semibold text-foreground">{p.nameEn}</span>
                  <span className="font-arabic text-sm font-medium text-primary/95" dir="rtl" lang="ur">
                    {p.nameUr}
                  </span>
                </div>
                <p
                  className="text-[11px] sm:text-xs text-foreground/90 leading-snug flex-1"
                  dir={translationLanguage === "urdu" ? "rtl" : "ltr"}
                  lang={translationLanguage === "urdu" ? "ur" : "en"}
                >
                  {translationLanguage === "urdu" ? p.compactUr : p.compactEn}
                </p>
              </div>
            ))}
          </div>

          <Accordion type="single" collapsible className="w-full border rounded-lg px-1">
            <AccordionItem value="what-rakat" className="border-0">
              <AccordionTrigger className="hover:no-underline py-2.5 text-sm font-medium">
                {translationLanguage === "urdu" ? "رکعت کیا ہے؟" : "What is a rakat?"}
              </AccordionTrigger>
              <AccordionContent className="pb-3 pt-0">
                <p
                  className="text-xs sm:text-sm text-foreground/90 leading-relaxed"
                  dir={translationLanguage === "urdu" ? "rtl" : "ltr"}
                >
                  {translationLanguage === "urdu"
                    ? "ایک مکمل رکعت: قیام، رکوع، دو سجدے و درمیانی احکام۔ منتخب نماز کے اوپر کل رکعتیں اور فرض/سنت وغیرہ کا خلاصہ دکھایا گیا ہے؛ نیچے صرف فرض رکعتوں کی تفصیل ہے۔"
                    : "One rakat is a full cycle: standing, bowing, two prostrations, and what lies between. The breakdown above shows totals; sections below cover fard rakats only."}
                </p>
                <p className="text-[11px] sm:text-xs text-muted-foreground mt-2 leading-relaxed border-t border-border/40 pt-2">
                  {translationLanguage === "urdu" ? RAKAT_DURATION_HINT_UR : RAKAT_DURATION_HINT_EN}
                </p>
              </AccordionContent>
            </AccordionItem>
          </Accordion>

          <details className="group rounded-lg border border-dashed border-border/70 bg-muted/20 px-2.5 py-2 text-sm">
            <summary className="cursor-pointer list-none font-medium text-foreground flex items-center gap-2 text-xs sm:text-sm [&::-webkit-details-marker]:hidden">
              <span className="text-muted-foreground group-open:rotate-90 transition-transform">▸</span>
              {translationLanguage === "urdu"
                ? "مکمل وضاحت (شروع اور اختتام)"
                : "Full notes (start & end of each window)"}
            </summary>
            <div className="mt-2 pt-2 border-t border-border/50 space-y-3 text-xs sm:text-sm">
              {prayerWindows.map((p) => (
                <div key={p.id} className="space-y-1">
                  <div className="font-semibold text-foreground flex flex-wrap gap-x-2 items-baseline">
                    <span>{p.nameEn}</span>
                    <span className="font-arabic text-base text-primary/90" dir="rtl">
                      {p.nameUr}
                    </span>
                  </div>
                  <p
                    className="text-muted-foreground leading-relaxed"
                    dir={translationLanguage === "urdu" ? "rtl" : "ltr"}
                  >
                    {translationLanguage === "urdu" ? p.windowUr : p.windowEn}{" "}
                    <span className="text-foreground/80 font-medium">
                      {translationLanguage === "urdu" ? "اختتام: " : "Until: "}
                    </span>
                    {translationLanguage === "urdu" ? p.endsUr : p.endsEn}
                  </p>
                </div>
              ))}
            </div>
          </details>
        </CardContent>
      </Card>

      <Tabs
        value={effectivePrayer}
        onValueChange={(v) => {
          setActivePrayer(v);
          setLearnerStep(0);
        }}
        className="space-y-3 min-w-0"
      >
        <TabsList
          className={cn(
            "grid w-full h-auto min-h-0 gap-1.5 p-1.5 bg-muted/60 rounded-xl border border-border/50",
            "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5",
            "items-stretch"
          )}
        >
          {prayers.map((p) => {
            const st = p.rakatStructure;
            const ur = translationLanguage === "urdu";
            return (
              <TabsTrigger
                key={p.id}
                value={p.id}
                className={cn(
                  "w-full min-w-0 flex-col gap-0.5 justify-center py-2 px-1.5 sm:px-2 text-center rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-md data-[state=active]:ring-1 data-[state=active]:ring-primary/20"
                )}
              >
                <span className="text-xs sm:text-sm font-semibold leading-tight line-clamp-2">{ur ? p.nameUrdu : p.name}</span>
                <span className="text-[10px] sm:text-xs leading-tight text-muted-foreground font-normal line-clamp-2">
                  {st
                    ? ur
                      ? `${p.rakat} فرض · کل ${st.totalRakatsAtThisPrayerTime}`
                      : `${p.rakat} Fard · ${st.totalRakatsAtThisPrayerTime} total`
                    : ur
                      ? `${p.rakat} رکعت`
                      : `${p.rakat} rakat`}
                </span>
              </TabsTrigger>
            );
          })}
        </TabsList>

        {prayers.map((prayer) => {
          const allItems: NamazDisplayItem[] = [];
          prayer.rakats.forEach((r) => {
            const items = resolveRakatItems(
              r,
              shared,
              shared.tashahhud_short,
              tashahhudFull
            );
            allItems.push(...items);
          });
          if (prayer.salam?.items) {
            for (const key of prayer.salam.items) {
              const item = shared[key];
              if (item) {
                allItems.push({ phase: "salam", ...item });
              }
            }
          }

          const rs = prayer.rakatStructure;
          const urMode = translationLanguage === "urdu";

          return (
            <TabsContent key={prayer.id} value={prayer.id} className="mt-4 space-y-4">
              {rs && (
                <Card className="border-2 border-primary/20 bg-primary/5 rounded-2xl shadow-sm">
                  <CardContent className="p-4 sm:p-6 space-y-3 sm:space-y-4">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="text-sm sm:text-base font-semibold leading-snug">
                        {urMode
                          ? `${prayer.nameUrdu}: اس وقت کل ${rs.totalRakatsAtThisPrayerTime} رکعت (${schoolShortLabel(fiqh, "ur")})`
                          : `${prayer.name}: ${rs.totalRakatsAtThisPrayerTime} rakat total at this time (${schoolShortLabel(fiqh, "en")})`}
                      </span>
                    </div>
                    <ol className="flex flex-col gap-2.5 sm:gap-2 list-none">
                      {rs.segments.map((seg) => (
                        <li
                          key={seg.order}
                          className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-lg border border-border/50 bg-background/60 p-2.5 sm:p-0 sm:border-0 sm:bg-transparent sm:gap-2 text-sm"
                        >
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-muted-foreground w-5 font-mono text-xs">
                              {seg.order}.
                            </span>
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-[10px] sm:text-xs font-medium",
                                segmentBadgeClass(seg.type)
                              )}
                            >
                              {seg.count}{" "}
                              {segmentTypeShort(seg.type, urMode ? "ur" : "en", fiqh)}
                            </Badge>
                          </div>
                          <span className="text-muted-foreground text-xs sm:text-sm leading-relaxed min-w-0 pl-7 sm:pl-0">
                            {urMode ? seg.labelUr : seg.labelEn}
                          </span>
                        </li>
                      ))}
                    </ol>
                    <p className="text-sm text-muted-foreground border-t pt-3 leading-relaxed sm:leading-7">
                      {urMode ? rs.guideExplanationUr : rs.guideExplanationEn}
                    </p>
                  </CardContent>
                </Card>
              )}
              <p className="text-xs sm:text-sm text-muted-foreground flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-1 sm:gap-x-2 sm:gap-y-1 rounded-lg bg-muted/30 border border-border/50 px-3 py-2.5">
                <span className="font-medium text-foreground">
                  {translationLanguage === "urdu" ? prayer.nameUrdu : prayer.name}
                </span>
                <span className="hidden sm:inline text-muted-foreground/70">·</span>
                <span>
                  {rs
                    ? urMode
                      ? `نیچے: صرف ${prayer.rakat} فرض رکعت`
                      : `Below: ${prayer.rakat} Fard rakat only`
                    : translationLanguage === "urdu"
                      ? `${prayer.rakat} رکعت`
                      : `${prayer.rakat} rakat`}
                </span>
                <span className="hidden sm:inline text-muted-foreground/70">·</span>
                <span>
                  {translationLanguage === "urdu"
                    ? `تفصیلی مراحل: ${allItems.length} — قدم بہ قدم موڈ میں ایک ایک مرحلہ`
                    : `${allItems.length} detailed steps — open Learner mode for one step at a time`}
                </span>
              </p>
                <div className="space-y-4">
                  <Accordion type="multiple" className="w-full">
                    {prayer.rakats.map((rakat) => {
                      const items = resolveRakatItems(
                        rakat,
                        shared,
                        shared.tashahhud_short,
                        tashahhudFull
                      );
                      return (
                        <AccordionItem
                          key={rakat.rakatNumber}
                          value={`${prayer.id}-rakat-${rakat.rakatNumber}`}
                          className="border rounded-lg px-2.5 sm:px-3 mb-1.5 data-[state=open]:mb-2 bg-card/50 shadow-sm"
                        >
                          <AccordionTrigger className="hover:no-underline py-2.5 sm:py-3 items-start text-left min-h-0">
                            <div className="flex flex-col gap-2 pr-2 w-full min-w-0 text-left">
                              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                                <Badge variant="quran" className="text-xs sm:text-sm">
                                  {translationLanguage === "urdu"
                                    ? `فرض · رکعت ${rakat.rakatNumber} از ${prayer.rakat}`
                                    : `Fard · rakat ${rakat.rakatNumber} of ${prayer.rakat}`}
                                </Badge>
                                {rakat.tashahhud === "full" && (
                                  <Badge variant="outline" className="text-[10px] sm:text-xs font-normal">
                                    {translationLanguage === "urdu" ? "مکمل تشہد" : "Full Tashahhud"}
                                  </Badge>
                                )}
                                {rakat.tashahhud === "short" && (
                                  <Badge variant="outline" className="text-[10px] sm:text-xs font-normal">
                                    {translationLanguage === "urdu" ? "مختصر تشہد" : "Short Tashahhud"}
                                  </Badge>
                                )}
                              </div>
                              <p className="text-xs sm:text-sm text-muted-foreground font-normal leading-relaxed max-w-prose line-clamp-2 sm:line-clamp-none">
                                {getRakatSubtitle(
                                  rakat.rakatNumber,
                                  prayer.rakat,
                                  rakat.tashahhud,
                                  translationLanguage === "english" ? "en" : "ur",
                                  fiqh,
                                  prayer.id
                                )}
                              </p>
                            </div>
                          </AccordionTrigger>
                          <AccordionContent>
                            <div className="space-y-2 pt-1 pb-3">
                              {items.map((item, idx) => {
                                const prevRakatsCount = prayer.rakats
                                  .slice(0, rakat.rakatNumber - 1)
                                  .reduce((sum, r) => sum + resolveRakatItems(r, shared, shared.tashahhud_short, tashahhudFull).length, 0);
                                const globalIdx = prevRakatsCount + idx;
                                const totalItems = allItems.length;
                                return (
                                  <NamazStepCard
                                    key={idx}
                                    item={item}
                                    phase={item.phase}
                                    showTransliteration={showTransliteration}
                                    translationLanguage={translationLanguage}
                                    stepIndex={globalIdx}
                                    totalSteps={totalItems}
                                  />
                                );
                              })}
                            </div>
                          </AccordionContent>
                        </AccordionItem>
                      );
                    })}
                  </Accordion>
                  {prayer.salam?.items && (
                    <div className="rounded-lg border bg-muted/20 p-3 space-y-2">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-1">
                        <div className="flex items-center gap-2">
                          <PostureIcon phase="salam" />
                          <Badge variant="secondary" className="text-xs sm:text-sm">
                            {translationLanguage === "urdu" ? "سلام (تمام رکعات کے بعد)" : "Salam (after all rakats)"}
                          </Badge>
                        </div>
                      </div>
                      <p className="text-[11px] sm:text-xs text-muted-foreground mb-2">
                        {translationLanguage === "urdu"
                          ? "دائیں اور بائیں طرف سر موڑ کر سلام — نماز مکمل۔"
                          : "Turn your head right and left to say salam — the prayer is complete."}
                      </p>
                      <div className="space-y-2">
                        {prayer.salam.items.map((key, idx) => {
                          const item = shared[key];
                          if (!item) return null;
                          const prevCount = prayer.rakats.reduce(
                            (sum, r) => sum + resolveRakatItems(r, shared, shared.tashahhud_short, tashahhudFull).length,
                            0
                          );
                          return (
                            <NamazStepCard
                              key={key}
                              item={{ phase: "salam", ...item }}
                              phase="salam"
                              showTransliteration={showTransliteration}
                              translationLanguage={translationLanguage}
                              stepIndex={prevCount + idx}
                              totalSteps={allItems.length}
                            />
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
            </TabsContent>
          );
        })}
      </Tabs>
      </>
      )}
    </Container>
  );
}

function NamazPageFallback() {
  return (
    <div
      className="flex min-h-[40vh] w-full items-center justify-center text-muted-foreground"
      role="status"
    >
      Loading…
    </div>
  );
}

export default function NamazPage() {
  return (
    <Suspense fallback={<NamazPageFallback />}>
      <NamazPageContent />
    </Suspense>
  );
}
