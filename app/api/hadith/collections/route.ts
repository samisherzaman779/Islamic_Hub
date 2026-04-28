import { NextResponse } from "next/server";
import { ProcessedChunkRepository } from "@/lib/data/processed-chunk-repository";
import { normalizeCollectionSlug } from "@/lib/hadith/collection-slug";
import type { HadithChunkMetadata } from "@/types/schema";

const repo = new ProcessedChunkRepository();

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const sectParam = searchParams.get("sect")?.trim().toLowerCase();
    const sectFilter =
      sectParam === "sunni" || sectParam === "jafri" ? sectParam : null;

    const chunks = await repo.getAllChunks();
    let hadithChunks = chunks.filter((c) => c.type === "hadith") as Array<{
      metadata: HadithChunkMetadata;
    }>;

    if (sectFilter) {
      hadithChunks = hadithChunks.filter((c) => {
        const s = c.metadata.sect ?? "sunni";
        return s === sectFilter;
      });
    }

    const collections = new Map<
      string,
      { id: string; name: string; count: number; sect: "sunni" | "jafri" }
    >();
    for (const chunk of hadithChunks) {
      const meta = chunk.metadata;
      const id = normalizeCollectionSlug(meta.collection);
      const sect = meta.sect ?? "sunni";
      const existing = collections.get(id);
      collections.set(id, {
        id,
        name: meta.collection,
        count: (existing?.count ?? 0) + 1,
        sect: existing?.sect ?? sect,
      });
    }

    const list = Array.from(collections.values());
    return NextResponse.json({ collections: list });
  } catch (err) {
    console.error("[API] /api/hadith/collections:", err);
    return NextResponse.json(
      { error: "Failed to load collections" },
      { status: 500 }
    );
  }
}
