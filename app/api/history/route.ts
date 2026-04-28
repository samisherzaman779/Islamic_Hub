import { NextRequest, NextResponse } from "next/server";
import { loadHistoryRawEntries } from "@/lib/history/load-entries";
import type { HistoryEra } from "@/types/schema";

export const revalidate = 3600;

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const era = searchParams.get("era")?.toLowerCase() as HistoryEra | undefined;
  const items = await loadHistoryRawEntries();
  const list =
    era && ["rashidun", "umayyad", "abbasid"].includes(era)
      ? items.filter((e) => String(e.era).toLowerCase() === era)
      : items;
  return NextResponse.json(
    { count: list.length, items: list },
    { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } }
  );
}
