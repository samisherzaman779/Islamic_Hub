/**
 * Indexer — separates embedding generation from indexing.
 * 1. Fetch chunks from repository
 * 2. Generate embeddings (embedding service)
 * 3. Add to vector store
 */

import type { IChunkRepository } from "@/lib/data";
import type { IEmbeddingService } from "@/lib/embeddings/embedding-service";
import type { IVectorStore } from "./interface";

const BATCH_SIZE = 32;

const RETRIES = 4;
const RETRY_BASE_MS = 1500;

function isTransientDbError(err: unknown): boolean {
  const code = (err as NodeJS.ErrnoException)?.code;
  return (
    code === "ECONNRESET" ||
    code === "ETIMEDOUT" ||
    code === "ECONNREFUSED" ||
    code === "EPIPE" ||
    (typeof (err as { message?: string })?.message === "string" &&
      /connection.*(closed|terminated|reset)/i.test(
        (err as { message: string }).message
      ))
  );
}

async function withDbRetries<T>(label: string, fn: () => Promise<T>): Promise<T> {
  let last: unknown;
  for (let attempt = 0; attempt < RETRIES; attempt++) {
    try {
      return await fn();
    } catch (e) {
      last = e;
      if (attempt < RETRIES - 1 && isTransientDbError(e)) {
        const ms = RETRY_BASE_MS * Math.pow(2, attempt);
        console.warn(
          `  [warn] ${label}: ${(e as NodeJS.ErrnoException)?.code ?? "error"} — retry ${attempt + 1}/${RETRIES - 1} in ${ms}ms`
        );
        await new Promise((r) => setTimeout(r, ms));
        continue;
      }
      throw e;
    }
  }
  throw last;
}

export async function buildIndex(
  repository: IChunkRepository,
  embeddingService: IEmbeddingService,
  vectorStore: IVectorStore
): Promise<{ indexed: number }> {
  const chunks = await repository.getAllChunks();
  if (chunks.length === 0) return { indexed: 0 };

  // Clear existing (for rebuild)
  if ("clear" in vectorStore && typeof vectorStore.clear === "function") {
    (vectorStore as { clear: () => void }).clear();
  } else if ("rebuild" in vectorStore) {
    await withDbRetries("TRUNCATE rag_chunks", () => vectorStore.rebuild!());
  }

  let indexed = 0;
  const totalBatches = Math.ceil(chunks.length / BATCH_SIZE);
  const logInterval = Math.max(1, Math.floor(totalBatches / 20));

  for (let i = 0; i < chunks.length; i += BATCH_SIZE) {
    const batchNum = Math.floor(i / BATCH_SIZE) + 1;
    const batch = chunks.slice(i, i + BATCH_SIZE);
    const texts = batch.map((c) => c.text);
    const vectors = await embeddingService.embedBatch(texts);
    await withDbRetries(`insert batch ${batchNum}/${totalBatches}`, () =>
      vectorStore.add(
        batch.map((payload, j) => ({ payload, vector: vectors[j]! }))
      )
    );
    indexed += batch.length;
    if (batchNum % logInterval === 0 || batchNum === totalBatches) {
      const pct = ((indexed / chunks.length) * 100).toFixed(1);
      console.log(`  [${indexed}/${chunks.length}] ${pct}% — batch ${batchNum}/${totalBatches}`);
    }
  }

  return { indexed };
}
