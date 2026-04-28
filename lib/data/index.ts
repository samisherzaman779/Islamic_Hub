/**
 * DATA LAYER — Repository pattern
 *
 * RAG must NOT read raw JSON directly. Use IChunkRepository.
 * Source: Preprocessed output from scripts/preprocess/run.ts
 */

export type { IChunkRepository } from "./repository";
export { ProcessedChunkRepository } from "./processed-chunk-repository";
