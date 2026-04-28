/**
 * Repository pattern — RAG must NOT read raw JSON directly.
 * This interface is the only way to access chunk data.
 */

import type { EmbeddingPayload, ChunkId, ChunkMetadata } from "@/types/schema";

export interface IChunkRepository {
  /** Get all embedding-ready chunks (for indexing) */
  getAllChunks(): Promise<EmbeddingPayload[]>;

  /** Get chunk by ID */
  getChunkById(id: ChunkId): Promise<EmbeddingPayload | null>;

  /** Get chunks by IDs (batch) */
  getChunksByIds(ids: ChunkId[]): Promise<EmbeddingPayload[]>;

  /** Check if repository is loaded/ready */
  isReady(): boolean;
}
