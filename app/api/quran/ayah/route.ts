import { NextResponse } from "next/server";
import { getAyahsBySurah } from "@/lib/data/raw-quran-reader";
import { ProcessedChunkRepository } from "@/lib/data/processed-chunk-repository";
import { QURAN_SURAHS } from "@/lib/data/surah-names";
import type { QuranChunkMetadata } from "@/types/schema";

const repo = new ProcessedChunkRepository();

/**
 * GET /api/quran/ayah?surah=5&ayah=55
 * GET /api/quran/ayah?surah=2&ayah=285&ayahEnd=286
 * Returns a single ayah or concatenated range from our platform's Quran data
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const surahParam = searchParams.get("surah");
  const ayahParam = searchParams.get("ayah");
  const ayahEndParam = searchParams.get("ayahEnd");

  const surah = surahParam ? parseInt(surahParam, 10) : NaN;
  const ayah = ayahParam ? parseInt(ayahParam, 10) : NaN;
  const ayahEnd = ayahEndParam ? parseInt(ayahEndParam, 10) : ayah;

  if (isNaN(surah) || surah < 1 || surah > 114 || isNaN(ayah) || ayah < 1) {
    return NextResponse.json({ error: "Invalid surah or ayah" }, { status: 400 });
  }
  if (ayahEnd < ayah) {
    return NextResponse.json({ error: "ayahEnd must be >= ayah" }, { status: 400 });
  }

  try {
    const rawAyahs = await getAyahsBySurah(surah);
    const isRange = ayahEnd > ayah;

    if (isRange) {
      const rangeAyahs = rawAyahs.filter(
        (a) => a.ayahNumber >= ayah && a.ayahNumber <= ayahEnd
      );
      if (rangeAyahs.length === 0) {
        return NextResponse.json({ error: "Ayah range not found" }, { status: 404 });
      }
      const surahInfo = QURAN_SURAHS.find((s) => s.number === surah);
      const arabic = rangeAyahs.map((a) => a.arabic).join(" ");
      const urduTranslation = rangeAyahs.map((a) => a.urduTranslation).join(" ");
      const englishTranslation = rangeAyahs
        .map((a) => a.englishTranslation)
        .filter(Boolean)
        .join(" ");
      const refStr =
        ayah === ayahEnd
          ? `${ayah}`
          : `${ayah}-${ayahEnd}`;
      return NextResponse.json({
        surah,
        ayah,
        ayahEnd,
        arabic,
        urduTranslation,
        englishTranslation: englishTranslation || undefined,
        reference: `Surah ${surahInfo?.transliteration ?? surah} ${refStr}`,
        ayahSegments: rangeAyahs.map((row) => ({
          ayah: row.ayahNumber,
          arabic: row.arabic,
        })),
      });
    }

    const found = rawAyahs.find((a) => a.ayahNumber === ayah);

    if (found) {
      const surahInfo = QURAN_SURAHS.find((s) => s.number === surah);
      return NextResponse.json({
        surah,
        ayah,
        arabic: found.arabic,
        urduTranslation: found.urduTranslation,
        englishTranslation: found.englishTranslation,
        reference: `Surah ${surahInfo?.transliteration ?? surah} ${ayah}`,
      });
    }

    // Fallback: chunks
    const chunks = await repo.getAllChunks();
    const quranChunks = chunks.filter(
      (c) =>
        c.type === "quran" &&
        (c.metadata as QuranChunkMetadata).surah === surah &&
        (c.metadata as QuranChunkMetadata).ayah === ayah
    ) as Array<{ metadata: QuranChunkMetadata }>;

    if (quranChunks.length > 0) {
      const m = quranChunks[0]!.metadata;
      const surahInfo = QURAN_SURAHS.find((s) => s.number === surah);
      return NextResponse.json({
        surah,
        ayah,
        arabic: m.arabic,
        urduTranslation: m.urdu_translation,
        englishTranslation: m.english_translation,
        reference: `Surah ${surahInfo?.transliteration ?? surah} ${ayah}`,
      });
    }

    return NextResponse.json({ error: "Ayah not found" }, { status: 404 });
  } catch (err) {
    console.error("[API] /api/quran/ayah:", err);
    return NextResponse.json(
      { error: "Failed to fetch ayah" },
      { status: 500 }
    );
  }
}
