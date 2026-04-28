import { NextResponse } from "next/server";
import { getAyahRowsForSurah } from "@/lib/data/quran-surah-ayah-list";
import { QURAN_SURAHS } from "@/lib/data/surah-names";
import type { ResolvedQuranAyahPayload, ResolveQuranBookmarkItem } from "@/lib/quran/bookmark-resolve-types";
import { QURAN_AYAH_RANGES } from "@/types/schema";

function parseBookmarkId(id: string): { surah: number; ayah: number } | null {
  const sep = id.indexOf("::");
  if (sep < 0) return null;
  const surah = parseInt(id.slice(0, sep), 10);
  const ayah = parseInt(id.slice(sep + 2), 10);
  if (!Number.isFinite(surah) || !Number.isFinite(ayah)) return null;
  return { surah, ayah };
}

/**
 * POST { ids: string[] } — each id is `surah::ayah` (same as localStorage Quran bookmarks).
 */
export async function POST(req: Request) {
  let body: { ids?: unknown };
  try {
    body = (await req.json()) as { ids?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const rawIds = body.ids;
  if (!Array.isArray(rawIds)) {
    return NextResponse.json({ error: "Expected ids array" }, { status: 400 });
  }

  const ids = rawIds
    .filter((x): x is string => typeof x === "string")
    .map((s) => s.trim())
    .filter(Boolean);

  if (ids.length === 0) {
    return NextResponse.json({ items: [] satisfies ResolveQuranBookmarkItem[] });
  }

  if (ids.length > 200) {
    return NextResponse.json({ error: "Too many ids (max 200)" }, { status: 400 });
  }

  try {
    const rowCache = new Map<number, Awaited<ReturnType<typeof getAyahRowsForSurah>>>();

    const items: ResolveQuranBookmarkItem[] = [];

    for (const id of ids) {
      const parsed = parseBookmarkId(id);
      if (!parsed) {
        items.push({ id, error: "Invalid bookmark id" });
        continue;
      }
      const { surah, ayah } = parsed;
      if (surah < 1 || surah > 114) {
        items.push({ id, error: "Invalid surah number" });
        continue;
      }
      const maxAyah = QURAN_AYAH_RANGES[surah];
      if (maxAyah == null || ayah < 1 || ayah > maxAyah) {
        items.push({ id, error: "Invalid ayah number for this surah" });
        continue;
      }

      if (!rowCache.has(surah)) {
        rowCache.set(surah, await getAyahRowsForSurah(surah));
      }
      const rows = rowCache.get(surah)!;
      const row = rows.find((r) => r.ayahNumber === ayah);
      if (!row) {
        items.push({ id, error: "Ayah not found in corpus" });
        continue;
      }

      const surahInfo = QURAN_SURAHS.find((s) => s.number === surah);
      const payload: ResolvedQuranAyahPayload = {
        surah,
        ayahNumber: ayah,
        arabic: row.arabic,
        urduTranslation: row.urduTranslation,
        englishTranslation: row.englishTranslation,
        surahInfo,
      };
      items.push({ id, ayah: payload });
    }

    return NextResponse.json({ items });
  } catch (e) {
    console.error("[API] POST /api/quran/bookmarks/resolve:", e);
    return NextResponse.json({ error: "Failed to resolve bookmarks" }, { status: 500 });
  }
}
