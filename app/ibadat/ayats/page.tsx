"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AyahCard } from "@/components/cards/AyahCard";
import { ReciterProvider } from "@/contexts/ReciterContext";
import { SurahPlaybackProvider } from "@/contexts/SurahPlaybackContext";
import { LearningModeProvider } from "@/contexts/LearningModeContext";
import { Container } from "@/components/layout/Container";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FilterInput } from "@/components/filters/FilterInput";
import { matchesText } from "@/lib/filters/text-filter";

interface AyatRef {
  id: string;
  surah: number;
  ayah?: number;
  ayahStart?: number;
  ayahEnd?: number;
  title: string;
  titleUrdu: string;
  category: string;
  topic?: string;
  explanation?: string;
}

interface AyatsData {
  ayats: AyatRef[];
}

interface AyahData {
  surah: number;
  ayah: number;
  /** Present when API returned a concatenated ayah range */
  ayahEnd?: number;
  /** Per-ayah Arabic for multi-ayah highlighting (same order as audio segments) */
  ayahSegments?: { ayah: number; arabic: string }[];
  arabic: string;
  urduTranslation: string;
  englishTranslation?: string;
  reference?: string;
}

const CATEGORIES = [
  { value: "all", label: "All" },
  { value: "protection", label: "Protection" },
  { value: "faith", label: "Faith" },
  { value: "daily", label: "Daily" },
  { value: "supplication", label: "Supplication" },
];

function getFetchUrl(ref: AyatRef): string {
  const surah = ref.surah;
  const ayah = ref.ayah ?? ref.ayahStart ?? 1;
  const ayahEnd = ref.ayahEnd;
  let url = `/api/quran/ayah?surah=${surah}&ayah=${ayah}`;
  if (ayahEnd != null && ayahEnd > ayah) {
    url += `&ayahEnd=${ayahEnd}`;
  }
  return url;
}

export default function AyatsPage() {
  const [refs, setRefs] = useState<AyatRef[]>([]);
  const [ayahs, setAyahs] = useState<Record<string, AyahData>>({});
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/ibadat/ayats")
      .then((res) => res.json())
      .then((d: AyatsData) => {
        setRefs(d.ayats ?? []);
        return d.ayats ?? [];
      })
      .then((list) => {
        const fetches = list.map((a) =>
          fetch(getFetchUrl(a))
            .then((r) => r.json())
            .then((data) => ({ key: a.id, data }))
        );
        return Promise.all(fetches);
      })
      .then((results) => {
        const map: Record<string, AyahData> = {};
        results.forEach(({ key, data }) => {
          if (!data.error) map[key] = data;
        });
        setAyahs(map);
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredRefs = useMemo(() => {
    let list = category === "all" ? refs : refs.filter((r) => r.category === category);
    if (search.trim()) {
      const q = search.trim();
      list = list.filter((ref) => {
        if (matchesText(ref.title, q) || matchesText(ref.titleUrdu, q) || matchesText(ref.topic ?? "", q) || matchesText(ref.explanation ?? "", q)) return true;
        const ayah = ayahs[ref.id];
        if (!ayah) return false;
        return (
          matchesText(ayah.arabic, q) ||
          matchesText(ayah.urduTranslation, q) ||
          matchesText(ayah.englishTranslation ?? "", q)
        );
      });
    }
    return list;
  }, [refs, ayahs, category, search]);

  if (loading) {
    return (
      <Container maxWidth="2xl" className="py-8 sm:py-10">
        <Skeleton className="h-8 w-48 mb-4" />
        <Skeleton className="h-96 w-full" />
      </Container>
    );
  }

  return (
    <LearningModeProvider>
      <ReciterProvider>
        <SurahPlaybackProvider surahId={1} totalAyahs={1}>
          <Container maxWidth="2xl" className="py-8 sm:py-10">
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" asChild>
                  <Link href="/ibadat">
                    <ArrowLeft className="h-4 w-4" />
                  </Link>
                </Button>
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold">Important Ayats</h1>
                  <p className="text-muted-foreground text-sm">
                    Key verses from the Quran for reflection and memorization
                  </p>
                </div>
              </div>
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
                placeholder="Search ayats..."
                value={search}
                onChange={setSearch}
                className="max-w-sm flex-1"
              />
            </div>

            <div className="space-y-6">
              {filteredRefs.map((ref) => {
                const ayah = ayahs[ref.id];
                if (!ayah) return null;
                return (
                  <div key={ref.id}>
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold">{ref.title}</h3>
                      <span className="text-sm text-muted-foreground">
                        — {ref.titleUrdu}
                      </span>
                      {ref.topic && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-muted">
                          {ref.topic}
                        </span>
                      )}
                    </div>
                    {ref.explanation && (
                      <p className="text-sm text-muted-foreground mb-3">
                        {ref.explanation}
                      </p>
                    )}
                    <AyahCard
                      ayahNumber={ayah.reference ?? `Surah ${ayah.surah} ${ayah.ayah}`}
                      arabic={ayah.arabic}
                      urduTranslation={ayah.urduTranslation}
                      englishTranslation={ayah.englishTranslation}
                      surah={ayah.surah}
                      playbackAyah={ayah.ayah}
                      ayahEnd={ayah.ayahEnd}
                      ayahSegments={ayah.ayahSegments}
                      ayahIndex={0}
                      totalAyahs={1}
                    />
                  </div>
                );
              })}
            </div>

            {filteredRefs.length === 0 && (
              <p className="text-center text-muted-foreground py-8">
                No ayats match your search.
              </p>
            )}
          </Container>
        </SurahPlaybackProvider>
      </ReciterProvider>
    </LearningModeProvider>
  );
}
