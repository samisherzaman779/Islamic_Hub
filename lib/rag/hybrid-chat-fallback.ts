/**
 * When pgvector/JSON RAG returns zero chunks, fall back to the same hybrid path used
 * by /api/search (vector + keyword + topic) and hydrate full `EmbeddingPayload`s from
 * `chunks.json` so the scholar still receives labeled scripture context.
 */

import { hybridSearch, type HybridSearchResult } from "@/lib/search/hybrid-search";
import { buildVectorQueryText } from "@/lib/search/query-normalizer";
import { ProcessedChunkRepository } from "@/lib/data/processed-chunk-repository";
import type { ChatIntent } from "@/lib/chat/intent";
import type { ChunkId, EmbeddingPayload } from "@/types/schema";
import type { RetrievedChunk } from "./retrieve";

const chunkRepo = new ProcessedChunkRepository();

/**
 * If the pool is light on hadith (common for prayer-style queries ranked on generic ayahs),
 * pull extra hadith via hybrid search and merge (dedup by id).
 */
export async function augmentRetrievedWithHadith(
  userQuery: string,
  expanded: string,
  existing: RetrievedChunk[],
  minHadith: number,
  maxTotal: number,
  options?: { boostMode?: "worship" | "figure" }
): Promise<RetrievedChunk[]> {
  const have = existing.filter((c) => c.payload.type === "hadith").length;
  if (have >= minHadith || existing.length >= maxTotal) return existing;
  const boostWorship = `${expanded} sahih muslim bukhari salah qiyam ruku sujood narrated`.slice(0, 500);
  const boostFigure = `${expanded} sahih bukhari muslim abu dawud companion narrated seerah ummah caliph`.slice(0, 500);
  const boost = (options?.boostMode === "figure" ? boostFigure : boostWorship);
  let raw = await hybridSearch(boost, {
    topK: 10,
    threshold: 0.07,
    hadithOnly: true,
    skipDiversity: true,
    useReranker: false,
    vectorPoolSize: 100,
  });
  if (raw.length === 0) {
    raw = await hybridSearch(userQuery, {
      topK: 12,
      threshold: 0.05,
      hadithOnly: true,
      skipDiversity: true,
      useReranker: false,
      vectorPoolSize: 120,
    });
  }
  const extra = await retrievedChunksFromHybridResults(raw);
  const seen = new Set(existing.map((c) => c.payload.id));
  const out = [...existing];
  for (const c of extra) {
    if (out.length >= maxTotal) break;
    if (c.payload.type !== "hadith") continue;
    if (seen.has(c.payload.id)) continue;
    seen.add(c.payload.id);
    out.push(c);
  }
  return out;
}

export async function retrievedChunksFromHybridResults(
  results: HybridSearchResult[]
): Promise<RetrievedChunk[]> {
  if (results.length === 0) return [];
  const ids = [...new Set(results.map((r) => r.id))] as ChunkId[];
  const blocks = await chunkRepo.getChunksByIds(ids);
  const byId = new Map<string, EmbeddingPayload>(blocks.map((p) => [p.id, p]));
  const out: RetrievedChunk[] = [];
  for (const r of results) {
    const p = byId.get(r.id);
    if (!p) continue;
    out.push({ payload: p, score: r.score, vectorSimilarity: r.score });
  }
  return out;
}

/**
 * Relaxed hybrid search for chat when primary RAG returns nothing.
 */
export async function chatHybridSearchFallback(
  userQuery: string,
  expansion: string,
  intent: ChatIntent
): Promise<RetrievedChunk[]> {
  const hadithOnly = intent === "hadith";
  const q = (expansion || userQuery).trim();
  const stripped = userQuery.replace(/\bhadiths?\b/gi, "").trim();
  const embedQ = buildVectorQueryText(stripped || userQuery);
  const base = {
    skipDiversity: true,
    useReranker: false,
    vectorPoolSize: 120,
    embeddingQuery: embedQ.length > 2 ? embedQ : undefined,
  } as const;

  const run = (threshold: number, topK: number, queryStr: string, only: boolean) =>
    hybridSearch(queryStr, {
      ...base,
      topK,
      threshold,
      hadithOnly: only,
    });

  let raw = await run(0.12, 14, q, hadithOnly);
  if (raw.length === 0) {
    raw = await run(0.08, 16, q, hadithOnly);
  }
  if (raw.length === 0 && !hadithOnly) {
    raw = await run(0.08, 16, q, true);
  }
  if (raw.length === 0) {
    raw = await run(0.05, 18, userQuery, hadithOnly);
  }

  const chunks = await retrievedChunksFromHybridResults(raw);
  if (process.env.LOG_RAG === "1" || process.env.RAG_DEBUG === "1") {
    console.log(
      `[rag] ${JSON.stringify({
        stage: "retrieve.hybrid_chat_fallback",
        hybridHits: raw.length,
        hydrated: chunks.length,
      })}`
    );
  }
  return chunks;
}
