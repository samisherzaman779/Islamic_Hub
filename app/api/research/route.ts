/**
 * Islamic Research API
 * Unified search across Quran, Hadith, Sahaba, Topics
 * GET /api/research?q=query&type=all|quran|hadith|sahaba|topic
 */

import { NextResponse } from "next/server";
import { hybridSearch } from "@/lib/search/hybrid-search";
import { searchSahaba } from "@/lib/search/sahaba-search";
import { graphSearch } from "@/lib/search/graph-search";
import { QURAN_SURAHS } from "@/lib/data/surah-names";
import { stripUrduIfDuplicateOfArabic } from "@/lib/hadith/translation-sanitize";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim();
  const type = searchParams.get("type") ?? "all";

  if (!q || q.length < 2) {
    return NextResponse.json({
      quran: [],
      hadith: [],
      sahaba: [],
      topics: [],
      graph: [],
    });
  }

  try {
    const [hybridResults, sahaba, graph] = await Promise.all([
      hybridSearch(q, {
        topK: 20,
        threshold: 0.3,
        useReranker: false,
        quranOnly: type === "quran",
        hadithOnly: type === "hadith",
      }),
      type === "all" || type === "sahaba" ? searchSahaba(q, 8) : Promise.resolve([]),
      type === "all" || type === "topic" ? graphSearch(q, 10) : Promise.resolve([]),
    ]);

    const quran: Array<{
      surah: number;
      ayah: number;
      arabic: string;
      urduTranslation: string;
      englishTranslation?: string;
      reference: string;
      surahName: string;
    }> = [];
    const hadith: Array<{
      arabic: string;
      urduTranslation: string;
      englishTranslation?: string;
      reference: string;
      collection: string;
    }> = [];

    for (const r of hybridResults) {
      if (r.type === "quran" && r.surah != null && r.ayah != null) {
        const surahInfo = QURAN_SURAHS.find((s) => s.number === r.surah);
        const surahName = surahInfo?.transliteration ?? `Surah ${r.surah}`;
        quran.push({
          surah: r.surah,
          ayah: r.ayah,
          arabic: r.arabic,
          urduTranslation: r.urdu_translation,
          englishTranslation: r.english_translation,
          reference: r.reference,
          surahName,
        });
      } else {
        hadith.push({
          arabic: r.arabic,
          urduTranslation: stripUrduIfDuplicateOfArabic(
            r.urdu_translation,
            r.arabic
          ),
          englishTranslation: r.english_translation,
          reference: r.reference,
          collection: r.collection ?? "",
        });
      }
    }

    const topics = graph.filter((g) => g.nodeType === "topic");

    return NextResponse.json({
      quran,
      hadith,
      sahaba,
      topics,
      graph,
    });
  } catch (err) {
    console.error("[API] /api/research:", err);
    return NextResponse.json(
      { error: "Research search failed", quran: [], hadith: [], sahaba: [], topics: [], graph: [] },
      { status: 500 }
    );
  }
}
