/**
 * ProcessedChunkRepository — reads from preprocessing output only.
 * RAG uses this; never reads raw JSON.
 */

import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import type { EmbeddingPayload, ChunkId } from "@/types/schema";
import type { IChunkRepository } from "./repository";

const DEFAULT_CHUNKS_PATH = join(process.cwd(), "data", "processed", "chunks.json");

export class ProcessedChunkRepository implements IChunkRepository {
  private chunks: EmbeddingPayload[] = [];
  private chunksById: Map<ChunkId, EmbeddingPayload> = new Map();
  private loaded = false;
  /** Skip re-reading chunks.json until the file changes (mtime). */
  private lastChunksMtimeMs = 0;
  private chunksPath: string;

  constructor(chunksPath: string = DEFAULT_CHUNKS_PATH) {
    this.chunksPath = chunksPath;
  }

  async load(): Promise<void> {
    try {
      const st = await stat(this.chunksPath);
      if (this.loaded && st.mtimeMs <= this.lastChunksMtimeMs) {
        return;
      }
      const raw = await readFile(this.chunksPath, "utf-8");
      const data = JSON.parse(raw) as { chunks: EmbeddingPayload[] };
      if (!Array.isArray(data.chunks)) {
        throw new Error("Invalid chunks format: expected { chunks: EmbeddingPayload[] }");
      }
      this.chunks = data.chunks;
      this.chunksById = new Map(this.chunks.map((c) => [c.id, c]));
      this.lastChunksMtimeMs = st.mtimeMs;
      this.loaded = true;
    } catch (err) {
      throw new Error(`Failed to load processed chunks from ${this.chunksPath}: ${err}`);
    }
  }

  async getAllChunks(): Promise<EmbeddingPayload[]> {
    if (!this.loaded) await this.load();
    return [...this.chunks];
  }

  async getChunkById(id: ChunkId): Promise<EmbeddingPayload | null> {
    if (!this.loaded) await this.load();
    return this.chunksById.get(id) ?? null;
  }

  async getChunksByIds(ids: ChunkId[]): Promise<EmbeddingPayload[]> {
    if (!this.loaded) await this.load();
    return ids
      .map((id) => this.chunksById.get(id))
      .filter((c): c is EmbeddingPayload => c != null);
  }

  isReady(): boolean {
    return this.loaded;
  }
}
