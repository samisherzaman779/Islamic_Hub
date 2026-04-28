import { NextResponse } from "next/server";
import { ProcessedChunkRepository } from "@/lib/data/processed-chunk-repository";
import {
  hadithRefMatchesUserNumber,
  normalizeCollectionSlug,
} from "@/lib/hadith/collection-slug";
import type { HadithChunkMetadata } from "@/types/schema";
import { stripUrduIfDuplicateOfArabic } from "@/lib/hadith/translation-sanitize";

const repo = new ProcessedChunkRepository();

const DEFAULT_PAGE_SIZE = 28;
const MAX_PAGE_SIZE = 120;

function extractHadithNumber(ref: string): number {
  const m = ref.match(/:(\d+)$/) ?? ref.match(/(\d+)/);
  return m ? parseInt(m[1]!, 10) : 0;
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const id = (await params).id;
  if (!id) {
    return NextResponse.json({ error: "Invalid collection ID" }, { status: 400 });
  }

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim();
  const num = searchParams.get("num");
  const numStart = searchParams.get("numStart");
  const numEnd = searchParams.get("numEnd");

  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10) || 1);
  let pageSize = parseInt(searchParams.get("limit") ?? String(DEFAULT_PAGE_SIZE), 10);
  if (Number.isNaN(pageSize) || pageSize < 1) pageSize = DEFAULT_PAGE_SIZE;
  pageSize = Math.min(MAX_PAGE_SIZE, pageSize);

  const idNorm = normalizeCollectionSlug(id);

  try {
    const chunks = await repo.getAllChunks();
    const hadithChunks = chunks.filter((c) => {
      if (c.type !== "hadith") return false;
      const meta = c.metadata as HadithChunkMetadata;
      const chunkId = normalizeCollectionSlug(meta.collection);
      return chunkId === idNorm;
    }) as Array<{ metadata: HadithChunkMetadata }>;

    let hadiths = hadithChunks.map((chunk) => {
      const meta = chunk.metadata;
      return {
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
    });

    if (q) {
      const lower = q.toLowerCase();
      hadiths = hadiths.filter(
        (h) =>
          h.arabic.toLowerCase().includes(lower) ||
          h.urduTranslation?.toLowerCase().includes(lower) ||
          h.englishTranslation?.toLowerCase().includes(lower) ||
          h.reference.toLowerCase().includes(lower) ||
          (h.chapter && h.chapter.toLowerCase().includes(lower)) ||
          (h.narrator && h.narrator.toLowerCase().includes(lower)) ||
          (h.topic && h.topic.toLowerCase().includes(lower)) ||
          (h.keywords && h.keywords.some((k) => k.toLowerCase().includes(lower)))
      );
    }

    if (num) {
      const n = parseInt(num, 10);
      if (!isNaN(n)) {
        hadiths = hadiths.filter((h) =>
          hadithRefMatchesUserNumber(h.reference, h.hadithNumber, n)
        );
      }
    }

    if (numStart || numEnd) {
      const start = numStart ? parseInt(numStart, 10) : 0;
      const end = numEnd ? parseInt(numEnd, 10) : Infinity;
      if (!isNaN(start) || !isNaN(end)) {
        hadiths = hadiths.filter((h) => {
          const n = extractHadithNumber(h.reference);
          return n >= (isNaN(start) ? 0 : start) && n <= (isNaN(end) ? Infinity : end);
        });
      }
    }

    const total = hadiths.length;
    const chapters = [
      ...new Set(
        hadiths
          .map((h) => h.chapter?.trim())
          .filter((c): c is string => !!c && c.length > 0)
      ),
    ].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, totalPages);
    const offset = (safePage - 1) * pageSize;
    const slice = hadiths.slice(offset, offset + pageSize);

    const result = slice.map(({ hadithNumber: _, ...rest }) => rest);

    return NextResponse.json(
      {
        collection: hadithChunks[0]?.metadata.collection ?? id,
        hadiths: result,
        chapters,
        total,
        page: safePage,
        pageSize,
        totalPages,
        hasMore: offset + slice.length < total,
      },
      {
        headers: {
          "Cache-Control": "private, max-age=60, stale-while-revalidate=300",
        },
      }
    );
  } catch (err) {
    console.error("[API] /api/hadith/collections/[id]:", err);
    return NextResponse.json(
      { error: "Failed to load hadiths" },
      { status: 500 }
    );
  }
}
