import { NextResponse } from "next/server";
import { getJuzStartPages } from "@/lib/data/page-mapping";

export async function GET() {
  try {
    const pages = await getJuzStartPages();
    return NextResponse.json(pages);
  } catch (err) {
    console.error("[API] /api/quran/pages/juz-starts:", err);
    return NextResponse.json(
      { error: "Failed to load juz starts" },
      { status: 500 }
    );
  }
}
