import { NextResponse } from "next/server";
import { hybridSearch } from "@/lib/search/hybrid-search";
import { searchSahaba } from "@/lib/search/sahaba-search";
import { graphSearch } from "@/lib/search/graph-search";
import { QURAN_SURAHS } from "@/lib/data/surah-names";
import { mergeHybridById, pickHadithBalancedBySect } from "@/lib/hadith/sect-balance";
import { stripUrduIfDuplicateOfArabic } from "@/lib/hadith/translation-sanitize";

/**
 * Explore search: hybrid semantic search (vector embeddings + keyword ranking).
 * Includes Sahaba keyword search and graph search when type=all.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim();
  const type = searchParams.get("type") ?? "all";
  const relevanceForHadith = searchParams
    .getAll("rel")
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);
  const surahParam = searchParams.get("surah");
  const collection = searchParams.get("collection");
  const grade = searchParams.get("grade")?.trim();
  const narrator = searchParams.get("narrator")?.trim();
  const topic = searchParams.get("topic")?.trim();
  const sectParam = searchParams.get("sect")?.trim().toLowerCase();
  const sect =
    sectParam === "sunni" || sectParam === "jafri" ? sectParam : undefined;

  if (!q || q.length < 2) {
    return NextResponse.json({ results: [], sahaba: [], graph: [] });
  }

  try {
    const surahNum = surahParam ? parseInt(surahParam, 10) : undefined;

    // Sahaba search (keyword match) when searching all
    const sahabaPromise =
      type === "all" ? searchSahaba(q, 5) : Promise.resolve([]);

    // Graph search (entity detection + neighbors) when searching all
    const graphPromise =
      type === "all" ? graphSearch(q, 5) : Promise.resolve([]);

    let hybridResults = await hybridSearch(q, {
      topK: 30,
      threshold: 0.35,
      useReranker: false,
      quranOnly: type === "quran",
      hadithOnly: type === "hadith",
      surah: surahNum && !isNaN(surahNum) ? surahNum : undefined,
      collection: collection?.trim() || undefined,
      sect,
      grade: grade || undefined,
      narrator: narrator || undefined,
      topic: topic || undefined,
      relevanceMustMatchAny:
        relevanceForHadith.length > 0 ? relevanceForHadith : undefined,
    });

    if (type === "hadith" && !sect) {
      const jafriHits = await hybridSearch(q, {
        topK: 28,
        threshold: 0.22,
        useReranker: false,
        hadithOnly: true,
        sect: "jafri",
        collection: collection?.trim() || undefined,
        grade: grade || undefined,
        narrator: narrator || undefined,
        topic: topic || undefined,
        skipDiversity: true,
        vectorPoolSize: 72,
        relevanceMustMatchAny:
          relevanceForHadith.length > 0 ? relevanceForHadith : undefined,
      });
      const merged = mergeHybridById(hybridResults, jafriHits);
      hybridResults = pickHadithBalancedBySect(merged, 30);
    }

    const results = hybridResults.map((r) => {
      if (r.type === "quran" && r.surah != null) {
        const surahInfo = QURAN_SURAHS.find((s) => s.number === r.surah);
        const surahName = surahInfo?.transliteration ?? `Surah ${r.surah}`;
        const ref = `Surah ${surahName} ${r.reference}`;
        return {
          type: "quran" as const,
          surah: r.surah,
          ayah: r.ayah,
          arabic: r.arabic,
          urduTranslation: r.urdu_translation,
          englishTranslation: r.english_translation,
          reference: ref,
          ref,
          score: r.score,
        };
      }
      if (r.type === "knowledge") {
        return {
          type: "knowledge" as const,
          title: r.title,
          reference: r.reference,
          ref: r.reference,
          preview: r.previewText,
          category: r.category,
          urduTranslation: r.urdu_translation,
          score: r.score,
        };
      }
      if (r.type === "ibadat") {
        return {
          type: "ibadat" as const,
          title: r.title,
          reference: r.reference,
          ref: r.reference,
          preview: r.previewText,
          urduTranslation: r.urdu_translation,
          score: r.score,
        };
      }
      return {
        type: "hadith" as const,
        arabic: r.arabic,
        urduTranslation: stripUrduIfDuplicateOfArabic(
          r.urdu_translation,
          r.arabic
        ),
        englishTranslation: r.english_translation,
        reference: r.reference,
        ref: r.reference,
        score: r.score,
        collection: r.collection,
        sect: r.sect,
        grade: r.grade,
        chapter: r.chapter,
        narrator: r.narrator,
        topic: r.topic,
        keywords: r.keywords,
      };
    });

    const [sahaba, graph] = await Promise.all([sahabaPromise, graphPromise]);

    return NextResponse.json({ results, sahaba, graph });
  } catch (err) {
    console.error("[API] /api/search:", err);
    return NextResponse.json(
      { error: "Search failed", results: [] },
      { status: 500 }
    );
  }
}
