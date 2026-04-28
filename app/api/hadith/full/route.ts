/**
 * Single API for Browse All Hadiths page.
 * Loads chunks.json once and returns collections + all hadiths grouped by collection.
 * Avoids N+1 fetches (1 collections + N per-collection calls).
 */

import { NextResponse } from "next/server";
import { ProcessedChunkRepository } from "@/lib/data/processed-chunk-repository";
import type { HadithChunkMetadata } from "@/types/schema";
import { stripUrduIfDuplicateOfArabic } from "@/lib/hadith/translation-sanitize";

const repo = new ProcessedChunkRepository();

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const sectParam = searchParams.get("sect")?.trim().toLowerCase();
    const sectFilter =
      sectParam === "sunni" || sectParam === "jafri" ? sectParam : null;

    const capRaw = parseInt(searchParams.get("capPerCollection") ?? "0", 10);
    const capPerCollection =
      !Number.isNaN(capRaw) && capRaw > 0 && capRaw <= 500 ? capRaw : 0;

    const chunks = await repo.getAllChunks();
    let hadithChunks = chunks.filter((c) => c.type === "hadith") as Array<{
      metadata: HadithChunkMetadata;
    }>;

    if (sectFilter) {
      hadithChunks = hadithChunks.filter((c) => {
        const s = c.metadata.sect ?? "sunni";
        return s === sectFilter;
      });
    }

    const collectionsMap = new Map<
      string,
      {
        id: string;
        name: string;
        count: number;
        sect: "sunni" | "jafri";
        hadiths: Array<{
          reference: string;
          arabic: string;
          urduTranslation: string;
          englishTranslation?: string;
          collection: string;
          sect: "sunni" | "jafri";
          grade: string;
          chapter?: string;
          narrator?: string;
          topic?: string;
          keywords?: string[];
        }>;
      }
    >();

    for (const chunk of hadithChunks) {
      const meta = chunk.metadata;
      const id = meta.collection.toLowerCase().replace(/\s+/g, "-");
      const sect = meta.sect ?? "sunni";
      const grade = meta.grade ?? "Unknown";
      const entry = collectionsMap.get(id);

      const hadithEntry = {
        reference: meta.reference,
        arabic: meta.arabic,
        urduTranslation: stripUrduIfDuplicateOfArabic(
          meta.urdu_translation,
          meta.arabic
        ),
        englishTranslation: meta.english_translation,
        collection: meta.collection,
        sect,
        grade,
        chapter: meta.chapter,
        narrator: meta.narrator,
        topic: meta.topic,
        keywords: meta.keywords,
      };

      if (entry) {
        entry.count += 1;
        entry.hadiths.push(hadithEntry);
      } else {
        collectionsMap.set(id, {
          id,
          name: meta.collection,
          count: 1,
          sect,
          hadiths: [hadithEntry],
        });
      }
    }

    const collections = Array.from(collectionsMap.values()).map(
      ({ id, name, count, sect }) => ({ id, name, count, sect })
    );
    let truncated = false;
    const hadithsByCollection = Object.fromEntries(
      Array.from(collectionsMap.entries()).map(([k, v]) => {
        let list = v.hadiths;
        if (capPerCollection > 0 && list.length > capPerCollection) {
          truncated = true;
          list = list.slice(0, capPerCollection);
        }
        return [k, list];
      })
    );

    return NextResponse.json({
      collections,
      hadithsByCollection,
      capPerCollection: capPerCollection || null,
      truncated,
    });
  } catch (err) {
    console.error("[API] /api/hadith/full:", err);
    return NextResponse.json(
      { error: "Failed to load hadith data" },
      { status: 500 }
    );
  }
}
