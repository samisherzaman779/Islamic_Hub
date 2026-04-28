/**
 * Vector store factory — priority:
 * 1. VECTOR_STORE=local + DATABASE_URL → merge local JSON + Supabase (full RAG when each holds part of the corpus)
 * 2. VECTOR_STORE=local → data/processed/vector-index.json (offline dev)
 * 3. DATABASE_URL → Supabase Postgres + pgvector (Vercel-friendly)
 * 4. PINECONE_* → Pinecone (legacy)
 * 5. fallback → local JSON
 */

import type { IVectorStore } from "./interface";
import { LocalJsonVectorStore } from "./local-json-store";
import { MergeVectorStore } from "./merge-vector-store";
import { PineconeVectorStore } from "./pinecone-store";
import { SupabasePgVectorStore } from "./supabase-pg-store";

export function createVectorStore(): IVectorStore {
  const dbUrl = process.env.DATABASE_URL?.trim();
  const useLocal = process.env.VECTOR_STORE === "local";

  if (useLocal && dbUrl) {
    return new MergeVectorStore(new LocalJsonVectorStore(), new SupabasePgVectorStore());
  }

  if (useLocal) {
    return new LocalJsonVectorStore();
  }

  if (dbUrl) {
    return new SupabasePgVectorStore();
  }

  if (process.env.PINECONE_API_KEY && process.env.PINECONE_INDEX) {
    return new PineconeVectorStore(
      process.env.PINECONE_INDEX,
      process.env.PINECONE_NAMESPACE ?? undefined
    );
  }

  return new LocalJsonVectorStore();
}
