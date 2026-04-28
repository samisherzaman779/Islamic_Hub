import { NextResponse } from "next/server";
import { ProcessedChunkRepository } from "@/lib/data/processed-chunk-repository";
import type { HadithChunkMetadata, QuranChunkMetadata } from "@/types/schema";
import { stripUrduIfDuplicateOfArabic } from "@/lib/hadith/translation-sanitize";

const repo = new ProcessedChunkRepository();

function latinTokens(text: string): Set<string> {
  const w = text.toLowerCase().match(/[a-z][a-z0-9]{2,}/g) ?? [];
  return new Set(w);
}

function overlapSize(a: Set<string>, b: Set<string>): number {
  let n = 0;
  for (const x of a) if (b.has(x)) n += 1;
  return n;
}

/**
 * Related hadiths (same collection: topic / narrator / keyword overlap) and
 * Quran ayahs (Latin keyword overlap with ayah text).
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const collectionId = searchParams.get("collectionId")?.trim();
  const excludeRef = searchParams.get("excludeRef")?.trim() ?? "";
  const topic = searchParams.get("topic")?.trim() ?? "";
  const narrator = searchParams.get("narrator")?.trim() ?? "";
  const keywordsParam = searchParams.get("keywords")?.trim() ?? "";

  if (!collectionId) {
    return NextResponse.json(
      { error: "collectionId is required" },
      { status: 400 }
    );
  }

  const keywordSet = new Set(
    keywordsParam
      .split(/[,;|]/)
      .map((s) => s.trim().toLowerCase())
      .filter((s) => s.length >= 2)
  );

  try {
    const chunks = await repo.getAllChunks();
    const collLower = collectionId.toLowerCase();
    const hadithInColl = chunks.filter((c) => {
      if (c.type !== "hadith") return false;
      const m = c.metadata as HadithChunkMetadata;
      const id = m.collection.toLowerCase().replace(/\s+/g, "-");
      return id === collLower;
    }) as Array<{ metadata: HadithChunkMetadata }>;

    type HadithBrief = {
      reference: string;
      arabic: string;
      urduTranslation: string;
      reason: "topic" | "narrator" | "keyword";
    };

    const out: HadithBrief[] = [];
    const seen = new Set<string>();
    const topicLower = topic.toLowerCase();
    const narratorLower = narrator.toLowerCase();

    for (const { metadata: m } of hadithInColl) {
      if (!m.reference || m.reference === excludeRef) continue;
      let reason: HadithBrief["reason"] | null = null;
      if (narratorLower && (m.narrator ?? "").toLowerCase().includes(narratorLower)) {
        reason = "narrator";
      }
      if (
        topicLower &&
        ((m.topic ?? "").toLowerCase().includes(topicLower) ||
          (m.topics ?? []).some((t) => t.toLowerCase().includes(topicLower)))
      ) {
        reason = reason ?? "topic";
      }
      if (keywordSet.size > 0 && m.keywords?.length) {
        const hit = m.keywords.some((k) => keywordSet.has(k.toLowerCase()));
        if (hit) reason = reason ?? "keyword";
      }

      if (reason && !seen.has(m.reference)) {
        seen.add(m.reference);
        out.push({
          reference: m.reference,
          arabic: m.arabic,
          urduTranslation: stripUrduIfDuplicateOfArabic(
            m.urdu_translation,
            m.arabic
          ),
          reason,
        });
      }
      if (out.length >= 12) break;
    }

    const quranChunks = chunks.filter((c) => c.type === "quran") as Array<{
      metadata: QuranChunkMetadata;
    }>;
    const seedTokens = latinTokens(
      [topic, narrator, keywordsParam, ...keywordSet].join(" ")
    );
    const ayahScores: Array<{
      surah: number;
      ayah: number;
      arabic: string;
      urduTranslation: string;
      score: number;
    }> = [];

    if (seedTokens.size > 0) {
      for (const c of quranChunks) {
        const m = c.metadata;
        const blob = [m.arabic, m.urdu_translation, m.english_translation ?? ""].join(
          " "
        );
        const score = overlapSize(seedTokens, latinTokens(blob));
        if (score > 0) {
          ayahScores.push({
            surah: m.surah,
            ayah: m.ayah,
            arabic: m.arabic,
            urduTranslation: m.urdu_translation,
            score,
          });
        }
      }
    }

    ayahScores.sort((a, b) => b.score - a.score);

    return NextResponse.json(
      {
        relatedHadiths: out.slice(0, 6),
        relatedAyahs: ayahScores.slice(0, 5),
      },
      {
        headers: {
          "Cache-Control": "private, max-age=30, stale-while-revalidate=120",
        },
      }
    );
  } catch (err) {
    console.error("[API] /api/hadith/related:", err);
    return NextResponse.json(
      { error: "Failed to load related content", relatedHadiths: [], relatedAyahs: [] },
      { status: 500 }
    );
  }
}
