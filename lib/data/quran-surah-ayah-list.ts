/**
 * Unified ayah list for a surah — same source order as GET /api/quran/surahs/[id].
 * Prefer raw quran.json; fallback to processed quran chunks.
 */

import { getAyahsBySurah } from "@/lib/data/raw-quran-reader";
import { ProcessedChunkRepository } from "@/lib/data/processed-chunk-repository";
import type { QuranChunkMetadata } from "@/types/schema";

const repo = new ProcessedChunkRepository();

export type QuranAyahRow = {
  ayahNumber: number;
  arabic: string;
  urduTranslation: string;
  englishTranslation?: string;
};

export async function getAyahRowsForSurah(surahId: number): Promise<QuranAyahRow[]> {
  const rawAyahs = await getAyahsBySurah(surahId);
  if (rawAyahs.length > 0) {
    return rawAyahs.map((a) => ({
      ayahNumber: a.ayahNumber,
      arabic: a.arabic,
      urduTranslation: a.urduTranslation,
      englishTranslation: a.englishTranslation,
    }));
  }

  const chunks = await repo.getAllChunks();
  const quranChunks = chunks.filter(
    (c) => c.type === "quran" && (c.metadata as QuranChunkMetadata).surah === surahId
  ) as Array<{ metadata: QuranChunkMetadata }>;

  const ayahs = quranChunks.map((chunk) => {
    const meta = chunk.metadata;
    return {
      ayahNumber: meta.ayah,
      arabic: meta.arabic,
      urduTranslation: meta.urdu_translation,
      englishTranslation: meta.english_translation,
    };
  });

  ayahs.sort((a, b) => a.ayahNumber - b.ayahNumber);
  return ayahs;
}
