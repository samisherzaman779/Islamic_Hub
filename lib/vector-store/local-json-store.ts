/**
 * Local JSON vector store — in-memory cosine similarity search with disk persistence.
 * Implements IVectorStore. Persists to JSON file (not FAISS).
 * FAISS/Supabase/Pinecone can implement same interface.
 */

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join, dirname } from "node:path";
import type { EmbeddingPayload } from "@/types/schema";
import type { IVectorStore } from "./interface";
import type { SearchResult, VectorStoreSearchOptions } from "./types";
import { EMBEDDING_VERSION } from "@/types/schema";

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0;
  let dot = 0;
  for (let i = 0; i < a.length; i++) dot += a[i]! * b[i]!;
  return Math.max(0, Math.min(1, dot)); // Assume unit vectors, clamp to [0,1]
}

interface StoredItem {
  payload: EmbeddingPayload;
  vector: number[];
}

const DEFAULT_INDEX_PATH = join(process.cwd(), "data", "processed", "vector-index.json");

export class LocalJsonVectorStore implements IVectorStore {
  private items: StoredItem[] = [];
  private ready = false;
  private indexPath: string;

  constructor(indexPath: string = DEFAULT_INDEX_PATH) {
    this.indexPath = indexPath;
  }

  async add(entries: Array<{ payload: EmbeddingPayload; vector: number[] }>): Promise<void> {
    for (const { payload, vector } of entries) {
      this.items.push({ payload, vector });
    }
    this.ready = this.items.length > 0;
  }

  async search(
    queryVector: number[],
    options: VectorStoreSearchOptions = {}
  ): Promise<SearchResult[]> {
    const {
      topK = 10,
      threshold = 0,
      embeddingVersion = EMBEDDING_VERSION,
      payloadType,
    } = options;

    // embedding_version (+ optional type) before scoring so top-K is within that subset
    const results: SearchResult[] = this.items
      .filter((item) => item.payload.embedding_version === embeddingVersion)
      .filter((item) => !payloadType || item.payload.type === payloadType)
      .map((item) => ({
        payload: item.payload,
        score: cosineSimilarity(queryVector, item.vector),
      }))
      .filter((r) => r.score >= threshold)
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);

    return results;
  }

  async rebuild(): Promise<void> {
    this.items = [];
    this.ready = false;
    // Caller (rebuild-index script) will re-add via add() then save()
  }

  isReady(): boolean {
    return this.ready;
  }

  /** Load index from disk. Call before search in Next.js runtime. */
  async load(): Promise<void> {
    try {
      const raw = await readFile(this.indexPath, "utf-8");
      const data = JSON.parse(raw) as { items: StoredItem[] };
      this.items = data.items ?? [];
      this.ready = this.items.length > 0;
    } catch {
      this.items = [];
      this.ready = false;
    }
  }

  /** Save index to disk. Call after add() in rebuild script. */
  async save(): Promise<void> {
    await mkdir(dirname(this.indexPath), { recursive: true });
    await writeFile(
      this.indexPath,
      JSON.stringify({ items: this.items }),
      "utf-8"
    );
  }

  /** Clear for rebuild. Indexer calls before re-adding. */
  clear(): void {
    this.items = [];
    this.ready = false;
  }
}
