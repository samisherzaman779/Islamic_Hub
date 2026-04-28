import { NextResponse } from "next/server";
import { ProcessedChunkRepository } from "@/lib/data/processed-chunk-repository";
import { QURAN_SURAHS } from "@/lib/data/surah-names";
import { QURAN_AYAH_RANGES } from "@/types/schema";
import type { QuranChunkMetadata } from "@/types/schema";

const repo = new ProcessedChunkRepository();

export async function GET() {
  try {
    const chunks = await repo.getAllChunks();
    const quranChunks = chunks.filter((c) => c.type === "quran") as Array<{
      metadata: QuranChunkMetadata;
    }>;

    const surahAyahCounts = new Map<number, number>();
    for (const chunk of quranChunks) {
      const meta = chunk.metadata;
      const existing = surahAyahCounts.get(meta.surah) ?? 0;
      surahAyahCounts.set(meta.surah, existing + 1);
    }

    const surahs = QURAN_SURAHS.map((s) => ({
      ...s,
      ayahCount: surahAyahCounts.get(s.number) ?? QURAN_AYAH_RANGES[s.number] ?? 0,
    }));

    return NextResponse.json({ surahs });
  } catch (err) {
    console.error("[API] /api/quran/surahs:", err);
    return NextResponse.json(
      { error: "Failed to load surahs" },
      { status: 500 }
    );
  }
}
