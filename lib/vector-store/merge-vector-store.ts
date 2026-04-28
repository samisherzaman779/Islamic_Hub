/**
 * Merges two IVectorStore backends by chunk id, keeping the higher score.
 * Use when e.g. local `vector-index.json` has a partial set (e.g. hadith-heavy)
 * and Supabase has the rest (e.g. Quran) — search hits both and blends results.
 */

import type { EmbeddingPayload } from "@/types/schema";
import type { IVectorStore } from "./interface";
import type { SearchResult, VectorStoreSearchOptions } from "./types";

function mergeByMaxScore(
  batches: SearchResult[][],
  topK: number,
  threshold: number
): SearchResult[] {
  const best = new Map<string, SearchResult>();
  for (const batch of batches) {
    for (const r of batch) {
      if (r.score < threshold) continue;
      const id = r.payload.id;
      const prev = best.get(id);
      if (!prev || r.score > prev.score) {
        best.set(id, r);
      }
    }
  }
  return [...best.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

export class MergeVectorStore implements IVectorStore {
  constructor(
    private readonly a: IVectorStore,
    private readonly b: IVectorStore
  ) {}

  async search(
    queryVector: number[],
    options: VectorStoreSearchOptions = {}
  ): Promise<SearchResult[]> {
    const { topK = 10, threshold = 0 } = options;
    const [r1, r2] = await Promise.all([
      this.a
        .search(queryVector, options)
        .catch((e) => {
          if (process.env.LOG_RAG === "1" || process.env.RAG_DEBUG === "1") {
            console.warn("[MergeVectorStore] first store search failed", e);
          }
          return [] as SearchResult[];
        }),
      this.b
        .search(queryVector, options)
        .catch((e) => {
          if (process.env.LOG_RAG === "1" || process.env.RAG_DEBUG === "1") {
            console.warn("[MergeVectorStore] second store search failed", e);
          }
          return [] as SearchResult[];
        }),
    ]);
    return mergeByMaxScore([r1, r2], topK, threshold);
  }

  async add(entries: Array<{ payload: EmbeddingPayload; vector: number[] }>): Promise<void> {
    await Promise.all([this.a.add(entries), this.b.add(entries)]);
  }

  async rebuild(): Promise<void> {
    await Promise.all([
      this.a.rebuild?.() ?? Promise.resolve(),
      this.b.rebuild?.() ?? Promise.resolve(),
    ]);
  }

  isReady(): boolean {
    return this.a.isReady() || this.b.isReady();
  }

  async load(): Promise<void> {
    await Promise.allSettled([
      this.a.load?.() ?? Promise.resolve(),
      this.b.load?.() ?? Promise.resolve(),
    ]);
  }

  /** Pass-through if either backend implements save (e.g. LocalJsonVectorStore). */
  async save?(): Promise<void> {
    for (const s of [this.a, this.b]) {
      if ("save" in s && typeof (s as { save: () => Promise<void> }).save === "function") {
        await (s as { save: () => Promise<void> }).save();
        return;
      }
    }
  }
}
