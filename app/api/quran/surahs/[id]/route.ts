import { NextResponse } from "next/server";
import { getAyahRowsForSurah } from "@/lib/data/quran-surah-ayah-list";
import { QURAN_SURAHS } from "@/lib/data/surah-names";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const id = parseInt((await params).id, 10);
  if (isNaN(id) || id < 1 || id > 114) {
    return NextResponse.json({ error: "Invalid surah ID" }, { status: 400 });
  }

  try {
    const surahInfo = QURAN_SURAHS.find((s) => s.number === id);
    const rows = await getAyahRowsForSurah(id);

    const ayahs = rows.map((a) => ({
      ayahNumber: a.ayahNumber,
      arabic: a.arabic,
      urduTranslation: a.urduTranslation,
      englishTranslation: a.englishTranslation,
    }));

    return NextResponse.json({ surah: surahInfo, ayahs });
  } catch (err) {
    console.error("[API] /api/quran/surahs/[id]:", err);
    return NextResponse.json(
      { error: "Failed to load surah" },
      { status: 500 }
    );
  }
}
