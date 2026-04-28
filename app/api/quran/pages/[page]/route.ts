import { NextResponse } from "next/server";
import { getAyahsForPage } from "@/lib/data/page-mapping";
import { getJuzForPage } from "@/lib/data/juz-boundaries";
import { loadRawQuranAyahs } from "@/lib/data/raw-quran-reader";
import { QURAN_SURAHS } from "@/lib/data/surah-names";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ page: string }> }
) {
  const pageNum = parseInt((await params).page, 10);
  if (isNaN(pageNum) || pageNum < 1 || pageNum > 604) {
    return NextResponse.json({ error: "Invalid page (1-604)" }, { status: 400 });
  }

  try {
    const ayahRefs = await getAyahsForPage(pageNum);
    if (ayahRefs.length === 0) {
      return NextResponse.json({
        page: pageNum,
        ayahs: [],
        juz: null,
        surah: null,
      });
    }

    const allAyahs = await loadRawQuranAyahs();
    const byKey = new Map<string, { arabic: string; urdu_translation: string; english_translation?: string }>();
    for (const a of allAyahs) {
      byKey.set(`${a.surah}:${a.ayah}`, {
        arabic: a.arabic,
        urdu_translation: a.urdu_translation,
        english_translation: a.english_translation,
      });
    }

    const ayahs = ayahRefs.map((ref) => {
      const data = byKey.get(`${ref.surah}:${ref.ayah}`);
      return {
        surah: ref.surah,
        ayah: ref.ayah,
        arabic: data?.arabic ?? "",
        urduTranslation: data?.urdu_translation ?? "",
        englishTranslation: data?.english_translation,
      };
    });

    const juz = getJuzForPage(ayahRefs[0]);
    const firstSurahNum = ayahRefs[0]!.surah;
    const surahInfo = QURAN_SURAHS.find((s) => s.number === firstSurahNum);

    return NextResponse.json({
      page: pageNum,
      ayahs,
      juz,
      surah: surahInfo
        ? { number: surahInfo.number, arabic: surahInfo.arabic, transliteration: surahInfo.transliteration }
        : null,
    });
  } catch (err) {
    console.error("[API] /api/quran/pages/[page]:", err);
    return NextResponse.json(
      { error: "Failed to load page" },
      { status: 500 }
    );
  }
}
