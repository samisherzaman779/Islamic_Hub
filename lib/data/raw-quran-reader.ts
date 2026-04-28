/**
 * Raw Quran Reader — for display (line-by-line)
 * Reads data/raw/quran.json directly. Used when we need per-ayah display.
 * RAG uses ProcessedChunkRepository (chunks.json), NOT this.
 */

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { RawQuranAyah } from "@/types/schema";

const RAW_PATHS = [
  join(process.cwd(), "data", "raw", "quran.json"),
  join(process.cwd(), "data", "raw", "quran.sample.json"),
];

export async function loadRawQuranAyahs(): Promise<RawQuranAyah[]> {
  for (const path of RAW_PATHS) {
    try {
      const raw = await readFile(path, "utf-8");
      const data = JSON.parse(raw);
      const ayahs = Array.isArray(data) ? data : data.ayahs ?? data.quran ?? [];
      if (ayahs.length > 0) return ayahs;
    } catch {
      continue;
    }
  }
  return [];
}

/** Get ayahs for a surah — perfect line-by-line (1 ayah = 1 arabic + 1 urdu + 1 english) */
export async function getAyahsBySurah(
  surahId: number
): Promise<Array<{ ayahNumber: number; arabic: string; urduTranslation: string; englishTranslation?: string }>> {
  const ayahs = await loadRawQuranAyahs();
  return ayahs
    .filter((a) => a.surah === surahId)
    .sort((a, b) => a.ayah - b.ayah)
    .map((a) => ({
      ayahNumber: a.ayah,
      arabic: a.arabic,
      urduTranslation: a.urdu_translation,
      englishTranslation: a.english_translation,
    }));
}
