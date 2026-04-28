#!/usr/bin/env node
/**
 * Rebuild vector index — standalone script (NOT Next.js runtime)
 *
 * Usage: npm run rebuild-index
 *
 * 1. Load chunks from data/processed/chunks.json (via ProcessedChunkRepository)
 * 2. Generate embeddings (BgeEmbeddingService)
 * 3. Build index: Supabase pgvector (DATABASE_URL), else Pinecone (PINECONE_*), else local vector-index.json
 */

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ProcessedChunkRepository } from "../lib/data";
import { BgeEmbeddingService } from "../lib/embeddings/bge-embedding-service";
import { createVectorStore } from "../lib/vector-store/factory";
import { buildIndex } from "../lib/vector-store/indexer";

const ROOT = process.cwd();

async function loadEnvFile(): Promise<void> {
  try {
    const raw = await readFile(join(ROOT, ".env"), "utf-8");
    for (const line of raw.split("\n")) {
      const t = line.trim();
      if (!t || t.startsWith("#")) continue;
      const i = t.indexOf("=");
      if (i === -1) continue;
      const k = t.slice(0, i).trim();
      let v = t.slice(i + 1).trim();
      if (
        (v.startsWith('"') && v.endsWith('"')) ||
        (v.startsWith("'") && v.endsWith("'"))
      ) {
        v = v.slice(1, -1);
      }
      if (!process.env[k]) process.env[k] = v;
    }
  } catch {
    /* no .env */
  }
}

async function main(): Promise<void> {
  await loadEnvFile();
  console.log("Rebuilding vector index...\n");

  const repository = new ProcessedChunkRepository();
  await repository.load();

  const chunks = await repository.getAllChunks();
  if (chunks.length === 0) {
    console.log("No chunks found. Run 'npm run preprocess' first.");
    process.exit(1);
  }

  const useSupabase = !!process.env.DATABASE_URL?.trim();
  const usePinecone =
    !useSupabase &&
    !!(process.env.PINECONE_API_KEY && process.env.PINECONE_INDEX);
  const useDualIndex = useSupabase && process.env.VECTOR_STORE === "local";

  if (useDualIndex) {
    console.log("Using merged index: local vector-index.json + Supabase pgvector (DATABASE_URL)\n");
  } else if (useSupabase) {
    console.log("Using Supabase pgvector (DATABASE_URL)\n");
  } else if (usePinecone) {
    console.log("Using Pinecone (PINECONE_* env set)\n");
  }

  console.log(`Loading BGE model (first run may download ~50MB)...`);
  const embeddingService = new BgeEmbeddingService();
  await embeddingService.embed("warmup");
  console.log(`Model ready. Embedding ${chunks.length} chunks (CPU: ~1–2 min per 100 chunks)...\n`);
  const vectorStore = createVectorStore();
  const { indexed } = await buildIndex(repository, embeddingService, vectorStore);

  if (useSupabase) {
    console.log(`[OK] Indexed ${indexed} chunks to Supabase (public.rag_chunks)`);
    if (
      useDualIndex &&
      "save" in vectorStore &&
      typeof (vectorStore as { save: () => Promise<void> }).save === "function"
    ) {
      await (vectorStore as { save: () => Promise<void> }).save();
      console.log(`[OK] Also saved data/processed/vector-index.json (local half of merge)`);
    }
  } else if (usePinecone) {
    console.log(`[OK] Indexed ${indexed} chunks to Pinecone`);
  } else {
    console.log(`\nSaving index to disk...`);
    if ("save" in vectorStore && typeof (vectorStore as { save: () => Promise<void> }).save === "function") {
      await (vectorStore as { save: () => Promise<void> }).save();
    }
    console.log(`[OK] Indexed ${indexed} chunks`);
    console.log("[OK] Index saved to data/processed/vector-index.json");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
