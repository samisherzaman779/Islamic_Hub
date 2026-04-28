import { NextResponse } from "next/server";
import { getSurahToPageMap } from "@/lib/data/page-mapping";

export async function GET() {
  try {
    const map = await getSurahToPageMap();
    const obj: Record<number, number> = {};
    map.forEach((page, surah) => {
      obj[surah] = page;
    });
    return NextResponse.json(obj);
  } catch (err) {
    console.error("[API] /api/quran/pages/surah-map:", err);
    return NextResponse.json(
      { error: "Failed to load surah map" },
      { status: 500 }
    );
  }
}
