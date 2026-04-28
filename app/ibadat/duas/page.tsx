"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, BookMarked, Copy, Share2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTranslationLanguage } from "@/contexts/TranslationContext";
import { Container } from "@/components/layout/Container";
import { FilterInput } from "@/components/filters/FilterInput";
import { matchesText } from "@/lib/filters/text-filter";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface Dua {
  id: string;
  title: string;
  titleUrdu: string;
  category: string;
  arabic: string;
  urdu: string;
  english: string;
  transliteration?: string;
  source?: string;
  reference?: string;
}

interface DuasData {
  duas: Dua[];
}

const CATEGORIES = [
  { value: "all", label: "All" },
  { value: "daily", label: "Daily" },
  { value: "travel", label: "Travel" },
  { value: "protection", label: "Protection" },
  { value: "supplication", label: "Supplication" },
];

export default function DuasPage() {
  const [data, setData] = useState<DuasData | null>(null);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [showTransliteration, setShowTransliteration] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { language: translationLanguage } = useTranslationLanguage();

  useEffect(() => {
    fetch("/api/ibadat/duas")
      .then((res) => res.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, []);

  const filteredDuas = useMemo(() => {
    const duas = data?.duas ?? [];
    let list = category === "all" ? duas : duas.filter((d) => d.category === category);
    if (search.trim()) {
      const q = search.trim();
      list = list.filter(
        (d) =>
          matchesText(d.title, q) ||
          matchesText(d.titleUrdu, q) ||
          matchesText(d.arabic, q) ||
          matchesText(d.urdu, q) ||
          matchesText(d.english, q)
      );
    }
    return list;
  }, [data?.duas, category, search]);

  const handleCopy = async (dua: Dua) => {
    const textToCopy = [dua.arabic, dua.urdu, dua.english].filter(Boolean).join("\n\n");
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedId(dua.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      const textArea = document.createElement("textarea");
      textArea.value = textToCopy;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
      setCopiedId(dua.id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const handleShare = async (dua: Dua) => {
    const textToShare = [dua.arabic, dua.urdu, dua.english].filter(Boolean).join("\n\n");
    if (navigator.share) {
      try {
        await navigator.share({
          title: dua.title,
          text: textToShare,
        });
      } catch {
        handleCopy(dua);
      }
    } else {
      handleCopy(dua);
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

  const showEnglish = translationLanguage === "english";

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
            <h1 className="text-2xl sm:text-3xl font-bold">Duas</h1>
            <p className="text-muted-foreground text-sm">
              Authentic duas for daily life, travel, and protection
            </p>
          </div>
        </div>
        <Button
          variant={showTransliteration ? "secondary" : "outline"}
          size="sm"
          onClick={() => setShowTransliteration(!showTransliteration)}
        >
          {showTransliteration ? (
            <BookMarked className="h-4 w-4 mr-1.5" />
          ) : (
            <BookOpen className="h-4 w-4 mr-1.5" />
          )}
          Transliteration
        </Button>
      </div>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            {CATEGORIES.map((c) => (
              <SelectItem key={c.value} value={c.value}>
                {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FilterInput
          placeholder="Search duas..."
          value={search}
          onChange={setSearch}
          className="max-w-sm flex-1"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-1 md:grid-cols-2">
        {filteredDuas.map((d) => {
          const displayTranslation = showEnglish ? d.english : d.urdu;
          return (
            <Card key={d.id} className="overflow-hidden">
              <CardContent className="p-4 sm:p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold">{d.title}</h3>
                    <Badge variant="secondary" className="mt-1 text-xs">
                      {d.category}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handleCopy(d)}
                      aria-label="Copy"
                    >
                      {copiedId === d.id ? (
                        <Check className="h-4 w-4 text-green-600" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handleShare(d)}
                      aria-label="Share"
                    >
                      <Share2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div
                  dir="rtl"
                  lang="ar"
                  className="font-arabic arabic-readable text-lg text-[var(--arabic)]"
                >
                  {d.arabic}
                </div>
                {showTransliteration && d.transliteration && (
                  <div className="text-sm text-muted-foreground">
                    {d.transliteration}
                  </div>
                )}
                <div
                  dir={showEnglish ? "ltr" : "rtl"}
                  lang={showEnglish ? "en" : "ur"}
                  className={cn(
                    "translation-readable text-sm text-muted-foreground",
                    showEnglish && "italic"
                  )}
                >
                  {displayTranslation}
                </div>
                {(d.source || d.reference) && (
                  <p className="text-xs text-muted-foreground pt-2 border-t mt-2">
                    {[d.source, d.reference].filter(Boolean).join(" • ")}
                  </p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {filteredDuas.length === 0 && (
        <p className="text-center text-muted-foreground py-8">
          No duas match your search.
        </p>
      )}
    </Container>
  );
}
