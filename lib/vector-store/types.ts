/**
 * Vector store types
 */

import type { EmbeddingPayload } from "@/types/schema";

export interface SearchResult {
  payload: EmbeddingPayload;
  score: number;
}

export interface VectorStoreSearchOptions {
  topK?: number;
  /** Minimum similarity score (0–1). Results below threshold are filtered out. */
  threshold?: number;
  /** Only return chunks with this embedding_version. */
  embeddingVersion?: string;
  /**
   * Restrict ANN to one content type. Required for `hadithOnly` / `quranOnly` hybrid search:
   * otherwise global top-K is often all Quran and hadith never enters the candidate pool.
   */
  /** Restrict ANN to one payload.type (chat uses unfiltered ANN; explore may filter). */
  payloadType?: "quran" | "hadith" | "ibadat" | "knowledge" | "history";
}
