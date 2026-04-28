import { NextResponse } from "next/server";
import { ProcessedChunkRepository } from "@/lib/data/processed-chunk-repository";
import type { ResolvedHadithPayload, ResolveBookmarkItem } from "@/lib/hadith/bookmark-resolve-types";
import type { HadithChunkMetadata } from "@/types/schema";
import { stripUrduIfDuplicateOfArabic } from "@/lib/hadith/translation-sanitize";

const repo = new ProcessedChunkRepository();

/** Same slug as `app/api/hadith/collections/route.ts` and `[id]/route.ts` filter. */
function collectionSlugFromMeta(collection: string): string {
  return collection.toLowerCase().replace(/\s+/g, "-");
}

/**
 * POST { ids: string[] } — each id is `collectionSlug::reference` (same as localStorage bookmarks).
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
    return NextResponse.json({ items: [] satisfies ResolveBookmarkItem[] });
  }

  if (ids.length > 200) {
    return NextResponse.json({ error: "Too many ids (max 200)" }, { status: 400 });
  }

  try {
    const chunks = await repo.getAllChunks();
    const hadithChunks = chunks.filter((c) => c.type === "hadith") as Array<{
      metadata: HadithChunkMetadata;
    }>;

    const bySlugAndRef = new Map<string, HadithChunkMetadata>();
    for (const { metadata: meta } of hadithChunks) {
      const slug = collectionSlugFromMeta(meta.collection);
      const key = `${slug}::${meta.reference.trim()}`;
      if (!bySlugAndRef.has(key)) {
        bySlugAndRef.set(key, meta);
      }
    }

    const items: ResolveBookmarkItem[] = ids.map((id) => {
      const sep = id.indexOf("::");
      if (sep < 0) {
        return { id, error: "Invalid bookmark id" };
      }
      const collectionSlug = id.slice(0, sep).trim();
      const reference = id.slice(sep + 2).trim();
      if (!collectionSlug || !reference) {
        return { id, error: "Invalid bookmark id" };
      }
      if (collectionSlug === "global") {
        return { id, error: "Missing collection (legacy bookmark)" };
      }

      const meta = bySlugAndRef.get(`${collectionSlug}::${reference}`);
      if (!meta) {
        return { id, error: "Hadith not found in corpus" };
      }

      const hadith: ResolvedHadithPayload = {
        reference: meta.reference,
        arabic: meta.arabic,
        urduTranslation: stripUrduIfDuplicateOfArabic(
          meta.urdu_translation,
          meta.arabic
        ),
        englishTranslation: meta.english_translation,
        collection: meta.collection,
        hadithNumber: meta.hadith_number,
        sect: meta.sect ?? "sunni",
        grade: meta.grade ?? "Unknown",
        chapter: meta.chapter,
        narrator: meta.narrator,
        topic: meta.topic,
        keywords: meta.keywords,
      };

      return { id, hadith };
    });

    return NextResponse.json({ items });
  } catch (e) {
    console.error("[API] POST /api/hadith/bookmarks/resolve:", e);
    return NextResponse.json({ error: "Failed to resolve bookmarks" }, { status: 500 });
  }
}
