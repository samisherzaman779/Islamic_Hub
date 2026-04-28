/**
 * Vector store abstraction — RAG is NOT coupled to FAISS or any implementation.
 */

import type { EmbeddingPayload } from "@/types/schema";
import type { SearchResult, VectorStoreSearchOptions } from "./types";

export interface IVectorStore {
  /** Add vectors for payloads. Used during indexing. */
  add(payloads: Array<{ payload: EmbeddingPayload; vector: number[] }>): Promise<void>;

  /** Search for similar vectors. Returns top_k with metadata, filtered by threshold and embedding_version. */
  search(
    queryVector: number[],
    options?: VectorStoreSearchOptions
  ): Promise<SearchResult[]>;

  /** Rebuild index from chunk repository. Clears existing and re-indexes. */
  rebuild(): Promise<void>;

  /** Check if store has been built and is ready for search. */
  isReady(): boolean;

  /**
   * Optional: hydrate a persisted index before search (e.g. local JSON on disk).
   * In-memory-only stores may omit this.
   */
  load?(): Promise<void>;
}
