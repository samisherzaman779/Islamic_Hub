/**
 * Vector store layer — abstraction over FAISS/Supabase/Pinecone
 */

export type { IVectorStore } from "./interface";
export type { SearchResult, VectorStoreSearchOptions } from "./types";
export { LocalJsonVectorStore } from "./local-json-store";
export { PineconeVectorStore } from "./pinecone-store";
export { SupabasePgVectorStore } from "./supabase-pg-store";
export { MergeVectorStore } from "./merge-vector-store";
export { createVectorStore } from "./factory";
export { buildIndex } from "./indexer";
