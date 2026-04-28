/**
 * RAG LAYER
 *
 * Uses: IVectorStore (interface), IEmbeddingService, ProcessedChunkRepository
 * NOT coupled to FAISS. Embedding generation separate from indexing.
 */

export {
  retrieveRelevantContext,
  buildContextString,
  buildStructuredContextString,
  prioritizeRetrievedChunksForContext,
} from "./retrieve";
export type {
  RetrieveOptions,
  RetrievedContext,
  RetrievedChunk,
} from "./retrieve";
export { formatChunkReferenceLine, flattenChunkSourceFields } from "./chunk-source-fields";
export type { FlatChunkSourceFields } from "./chunk-source-fields";
export { computeRetrievalConfidence } from "./confidence";
export { ragLog } from "./rag-log";
export { filterRelevantChunks, filterRelevantScoredChunks } from "./relevance-filter";
export type { IChunkRepository } from "@/lib/data";
