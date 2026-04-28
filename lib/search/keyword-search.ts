/**
 * Keyword-based search for chunks.
 * Used when vector search returns few/no results (e.g. with MockEmbedding + multilingual queries).
 * Searches chunk text for any of the expanded keywords.
 */

import { ProcessedChunkRepository } from "@/lib/data";
import type { EmbeddingPayload } from "@/types/schema";
import type { RetrievalFilters } from "@/types";

export interface KeywordSearchResult {
  payload: EmbeddingPayload;
  score: number; // match count, higher = more keyword hits
}

/**
 * Search chunks by keywords. Returns chunks whose text contains any keyword.
 * Applies content filters (quran-only, hadith-only) and scores by match count.
 */
export async function keywordSearchChunks(
  keywords: string[],
  options: {
    topK?: number;
    filters?: RetrievalFilters;
  } = {}
): Promise<KeywordSearchResult[]> {
  const { topK = 30, filters = {} } = options;

  const repo = new ProcessedChunkRepository();
  await repo.load();
  if (!repo.isReady()) return [];

  const chunks = await repo.getAllChunks();

  const scored: KeywordSearchResult[] = [];

  for (const chunk of chunks) {
    if (filters.quranOnly && chunk.type !== "quran") continue;
    if (filters.hadithOnly && chunk.type !== "hadith") continue;

    const text = chunk.text.toLowerCase();
    let score = 0;
    for (const kw of keywords) {
      if (kw.length < 2) continue;
      const kwLower = kw.toLowerCase();
      if (text.includes(kwLower)) {
        score += 1;
        // Bonus for longer keyword matches
        if (kw.length >= 4) score += 0.5;
      }
    }

    if (score > 0) {
      scored.push({ payload: chunk, score });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}
