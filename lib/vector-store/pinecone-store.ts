/**
 * Pinecone vector store — cloud vector DB for production.
 * Implements IVectorStore. Uses PINECONE_API_KEY and PINECONE_INDEX env vars.
 */

import { Pinecone } from "@pinecone-database/pinecone";
import type { EmbeddingPayload } from "@/types/schema";
import type { IVectorStore } from "./interface";
import type { SearchResult, VectorStoreSearchOptions } from "./types";
import { EMBEDDING_VERSION } from "@/types/schema";

const MAX_PAYLOAD_TEXT_LEN = 3000;

function sanitizePayloadForMetadata(payload: EmbeddingPayload): EmbeddingPayload {
  if (payload.text.length <= MAX_PAYLOAD_TEXT_LEN) return payload;
  return {
    ...payload,
    text: payload.text.slice(0, MAX_PAYLOAD_TEXT_LEN) + "...",
  };
}

export class PineconeVectorStore implements IVectorStore {
  private client: Pinecone | null = null;
  private indexName: string;
  private namespace: string;
  private _ready = false;

  constructor(indexName?: string, namespace?: string) {
    this.indexName = indexName ?? process.env.PINECONE_INDEX ?? "quran-hadith-index";
    this.namespace = namespace ?? process.env.PINECONE_NAMESPACE ?? EMBEDDING_VERSION;
  }

  private getClient(): Pinecone {
    if (!this.client) {
      const apiKey = process.env.PINECONE_API_KEY;
      if (!apiKey) {
        throw new Error("PINECONE_API_KEY is required for PineconeVectorStore");
      }
      this.client = new Pinecone({ apiKey });
    }
    return this.client;
  }

  private getIndex() {
    return this.getClient().index(this.indexName);
  }

  async add(entries: Array<{ payload: EmbeddingPayload; vector: number[] }>): Promise<void> {
    const index = this.getIndex();
    const ns = index.namespace(this.namespace);

    const vectors = entries.map(({ payload, vector }) => {
      const safe = sanitizePayloadForMetadata(payload);
      return {
        id: String(payload.id).replace(/:/g, "-"),
        values: vector,
        metadata: {
          type: payload.type,
          embedding_version: payload.embedding_version,
          payload_json: JSON.stringify(safe),
        },
      };
    });

    await ns.upsert(vectors);
    this._ready = true;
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

    const index = this.getIndex();
    const ns = index.namespace(this.namespace);

    const filter =
      payloadType != null
        ? {
            $and: [
              { embedding_version: { $eq: embeddingVersion } },
              { type: { $eq: payloadType } },
            ],
          }
        : { embedding_version: { $eq: embeddingVersion } };

    const response = await ns.query({
      vector: queryVector,
      topK,
      includeMetadata: true,
      filter,
    });

    const matches = response.matches ?? [];
    const results: SearchResult[] = [];

    for (const m of matches) {
      const score = m.score ?? 0;
      if (score < threshold) continue;

      const payloadJson = (m.metadata as Record<string, unknown>)?.payload_json;
      if (typeof payloadJson !== "string") continue;

      try {
        const payload = JSON.parse(payloadJson) as EmbeddingPayload;
        if (payload.embedding_version !== embeddingVersion) continue;
        results.push({ payload, score });
      } catch {
        continue;
      }
    }

    return results.sort((a, b) => b.score - a.score);
  }

  async rebuild(): Promise<void> {
    const index = this.getIndex();
    await index.namespace(this.namespace).deleteAll();
    this._ready = false;
  }

  isReady(): boolean {
    return this._ready || !!(process.env.PINECONE_API_KEY && process.env.PINECONE_INDEX);
  }

  /** No-op for Pinecone — always ready. Kept for interface compatibility. */
  async load(): Promise<void> {
    this._ready = true;
  }
}
