"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, BookMarked, Copy, Share2, Check, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { HadithVoicePlayer } from "@/components/audio/HadithVoicePlayer";
import { useTranslationLanguage } from "@/contexts/TranslationContext";
import { Container } from "@/components/layout/Container";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface Kalma {
  id: number;
  name: string;
  nameUrdu: string;
  nameEnglish: string;
  arabic: string;
  urdu: string;
  english: string;
  transliteration?: string;
}

interface KalmasData {
  kalmas: Kalma[];
}

type KalmaView = "arabic" | "transliteration" | "translation";

function KalmaCard({
  kalma,
  translationLanguage,
  view,
}: {
  kalma: Kalma;
  translationLanguage: "urdu" | "english";
  view: KalmaView;
}) {
  const showEnglish = translationLanguage === "english";
  const displayTranslation = showEnglish ? kalma.english : kalma.urdu;

  return (
    <div className="space-y-4">
      {view === "arabic" && (
        <div
          dir="rtl"
          lang="ar"
          className="font-arabic arabic-readable text-xl sm:text-2xl text-[var(--arabic)]"
        >
          {kalma.arabic}
        </div>
      )}
      {view === "transliteration" && kalma.transliteration && (
        <div className="text-lg text-muted-foreground">
          {kalma.transliteration}
        </div>
      )}
      {view === "translation" && (
        <div
          dir={showEnglish ? "ltr" : "rtl"}
          lang={showEnglish ? "en" : "ur"}
          className={cn(
            "translation-readable text-muted-foreground",
            showEnglish && "italic"
          )}
        >
          {displayTranslation}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <HadithVoicePlayer
          arabic={kalma.arabic}
          translation={displayTranslation}
          lang={translationLanguage === "urdu" ? "ur" : "en"}
        />
      </div>
    </div>
  );
}

export default function KalmasPage() {
  const [data, setData] = useState<KalmasData | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<KalmaView>("arabic");
  const [expanded, setExpanded] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const { language: translationLanguage } = useTranslationLanguage();

  useEffect(() => {
    fetch("/api/ibadat/kalmas")
      .then((res) => res.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, []);

  const kalmas = data?.kalmas ?? [];
  const allValues = kalmas.map((k) => `kalma-${k.id}`);
  const allExpanded = kalmas.length > 0 && expanded.length === kalmas.length;

  const handleCopy = async (kalma: Kalma) => {
    const textToCopy = [kalma.arabic, kalma.urdu, kalma.english].filter(Boolean).join("\n\n");
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedId(kalma.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      const textArea = document.createElement("textarea");
      textArea.value = textToCopy;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
      setCopiedId(kalma.id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const handleShare = async (kalma: Kalma) => {
    const textToShare = [kalma.arabic, kalma.urdu, kalma.english].filter(Boolean).join("\n\n");
    if (navigator.share) {
      try {
        await navigator.share({
          title: kalma.name,
          text: textToShare,
        });
      } catch {
        handleCopy(kalma);
      }
    } else {
      handleCopy(kalma);
    }
  };

  const toggleExpandAll = () => {
    if (allExpanded) {
      setExpanded([]);
    } else {
      setExpanded(allValues);
    }
  };

  if (loading) {
    return (
      <Container maxWidth="2xl" className="py-8 sm:py-10">
        <Skeleton className="h-8 w-48 mb-4" />
        <Skeleton className="h-96 w-full" />
      </Container>
    );
  }

  return (
    <Container maxWidth="2xl" className="py-8 sm:py-10">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/ibadat">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">6 Kalmas</h1>
            <p className="text-muted-foreground text-sm">
              The six fundamental declarations of Islamic faith
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border p-0.5" role="group" aria-label="View toggle">
            {(["arabic", "transliteration", "translation"] as const).map((v) => (
              <Button
                key={v}
                variant={view === v ? "secondary" : "ghost"}
                size="sm"
                className="rounded-md"
                onClick={() => setView(v)}
              >
                {v === "arabic" && <BookOpen className="h-4 w-4 mr-1.5" />}
                {v === "transliteration" && <BookMarked className="h-4 w-4 mr-1.5" />}
                {v.charAt(0).toUpperCase() + v.slice(1)}
              </Button>
            ))}
          </div>
          <Button variant="outline" size="sm" onClick={toggleExpandAll}>
            {allExpanded ? (
              <>
                <ChevronUp className="h-4 w-4 mr-1.5" />
                Collapse All
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4 mr-1.5" />
                Expand All
              </>
            )}
          </Button>
        </div>
      </div>

      <Accordion
        type="multiple"
        value={expanded}
        onValueChange={setExpanded}
        className="space-y-2"
      >
        {kalmas.map((k) => (
          <AccordionItem key={k.id} value={`kalma-${k.id}`}>
            <Card>
              <AccordionTrigger className="px-4 py-4 hover:no-underline">
                <div className="flex items-center gap-3 text-left">
                  <Badge variant="quran" className="font-arabic shrink-0">
                    {k.id}
                  </Badge>
                  <div>
                    <p className="font-semibold">{k.name}</p>
                    <p className="text-sm text-muted-foreground">{k.nameUrdu}</p>
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <CardContent className="pt-0 pb-4 space-y-4">
                  <KalmaCard
                    kalma={k}
                    translationLanguage={translationLanguage}
                    view={view}
                  />
                  <div className="flex items-center gap-1 pt-2 border-t">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopy(k);
                      }}
                      aria-label="Copy"
                    >
                      {copiedId === k.id ? (
                        <Check className="h-4 w-4 text-green-600" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleShare(k);
                      }}
                      aria-label="Share"
                    >
                      <Share2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </AccordionContent>
            </Card>
          </AccordionItem>
        ))}
      </Accordion>
    </Container>
  );
}
