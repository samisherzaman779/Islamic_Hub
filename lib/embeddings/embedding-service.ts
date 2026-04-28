/**
 * Embedding service — separate from indexing.
 * Converts text to vectors. Used by both indexing and RAG query.
 */

export interface IEmbeddingService {
  /** Generate embedding for a single text. */
  embed(text: string): Promise<number[]>;

  /** Generate embeddings for multiple texts. Batched for efficiency. */
  embedBatch(texts: string[]): Promise<number[][]>;

  /** Embedding dimension. */
  readonly dimension: number;
}
