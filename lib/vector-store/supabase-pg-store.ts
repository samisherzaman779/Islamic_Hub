/**
 * Supabase Postgres + pgvector — IVectorStore for Vercel/serverless (no local JSON / no Pinecone).
 * Requires DATABASE_URL and migration supabase/migrations/*_rag_chunks_pgvector.sql applied.
 */

import postgres from "postgres";
import type { EmbeddingPayload } from "@/types/schema";
import type { IVectorStore } from "./interface";
import type { SearchResult, VectorStoreSearchOptions } from "./types";
import { EMBEDDING_VERSION } from "@/types/schema";

/** Argument type for `sql.json()` (postgres `JSONValue`, not `Record<string, unknown>`). */
type PostgresJson = Parameters<postgres.Sql["json"]>[0];

/** PgBouncer (pooler :6543) does not support prepared statements the same way. */
function postgresOptionsFromUrl(url: string): Parameters<typeof postgres>[1] {
  const pooler =
    url.includes("pooler.supabase.com") || /:6543(\/|\?|$)/.test(url);
  return {
    max: 1,
    // 0 = never drop idle sockets. Rebuild-index spends long stretches in embedBatch (no DB traffic);
    // a low idle_timeout closes the pooler connection, then the next INSERT gets ECONNRESET.
    idle_timeout: 0,
    connect_timeout: 60,
    ssl: "require",
    ...(pooler ? { prepare: false as const } : {}),
  };
}

function isTransientPgError(err: unknown): boolean {
  const code =
    err && typeof err === "object" && "code" in err
      ? String((err as { code: unknown }).code)
      : "";
  return (
    code === "ECONNRESET" ||
    code === "ETIMEDOUT" ||
    code === "ECONNREFUSED" ||
    code === "EPIPE"
  );
}

const EMBED_DIM = 384;

function formatVectorLiteral(v: number[]): string {
  if (v.length !== EMBED_DIM) {
    throw new Error(
      `Expected ${EMBED_DIM}-dimensional embedding, got ${v.length}`
    );
  }
  return `[${v.map((x) => (Number.isFinite(x) ? x : 0)).join(",")}]`;
}

export class SupabasePgVectorStore implements IVectorStore {
  private client: ReturnType<typeof postgres> | null = null;
  private _ready = false;

  private getSql(): ReturnType<typeof postgres> {
    if (!this.client) {
      const url = process.env.DATABASE_URL?.trim();
      if (!url) {
        throw new Error("DATABASE_URL is required for SupabasePgVectorStore");
      }
      this.client = postgres(url, postgresOptionsFromUrl(url));
    }
    return this.client;
  }

  /** Drop pooled connection so the next query opens a fresh TCP session (after pooler/network reset). */
  private async resetClient(): Promise<void> {
    if (this.client) {
      try {
        await this.client.end({ timeout: 15 });
      } catch {
        /* ignore */
      }
      this.client = null;
    }
  }

  async add(
    entries: Array<{ payload: EmbeddingPayload; vector: number[] }>
  ): Promise<void> {
    const maxAttempts = 4;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const sql = this.getSql();
        for (const { payload, vector } of entries) {
          const vecLit = formatVectorLiteral(vector);
          await sql`
            INSERT INTO public.rag_chunks (id, embedding, embedding_version, payload)
            VALUES (
              ${payload.id},
              ${sql.unsafe(`'${vecLit}'::vector(${EMBED_DIM})`)},
              ${payload.embedding_version},
              ${sql.json(JSON.parse(JSON.stringify(payload)) as PostgresJson)}
            )
            ON CONFLICT (id) DO UPDATE SET
              embedding = EXCLUDED.embedding,
              embedding_version = EXCLUDED.embedding_version,
              payload = EXCLUDED.payload
          `;
        }
        this._ready = true;
        return;
      } catch (err) {
        if (!isTransientPgError(err) || attempt === maxAttempts) throw err;
        await this.resetClient();
      }
    }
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

    const sql = this.getSql();
    const vecLit = formatVectorLiteral(queryVector);

    /** Global ANN can return Quran-only top-K; over-fetch then filter by type. */
    const fetchK = payloadType
      ? Math.min(Math.max(topK * 25, 80), 4000)
      : topK;

    const rows = (await sql.unsafe(
      `SELECT id, payload, similarity
       FROM public.match_rag_chunks($1::vector(${EMBED_DIM}), $2::integer, $3::text)`,
      [vecLit, fetchK, embeddingVersion]
    )) as Array<{ id: string; payload: unknown; similarity: number }>;

    const results: SearchResult[] = [];
    for (const row of rows) {
      const sim = Number(row.similarity);
      if (sim < threshold) continue;
      const payload = row.payload as EmbeddingPayload;
      if (payload?.embedding_version !== embeddingVersion) continue;
      if (payloadType && payload.type !== payloadType) continue;
      results.push({ payload, score: sim });
    }

    return results.sort((a, b) => b.score - a.score).slice(0, topK);
  }

  async rebuild(): Promise<void> {
    const sql = this.getSql();
    await sql`TRUNCATE TABLE public.rag_chunks`;
    this._ready = false;
  }

  isReady(): boolean {
    return this._ready;
  }

  async load(): Promise<void> {
    try {
      const sql = this.getSql();
      const rows = await sql`
        SELECT COUNT(*)::int AS n FROM public.rag_chunks
      `;
      const n = Number((rows[0] as { n: number } | undefined)?.n ?? 0);
      this._ready = n > 0;
    } catch {
      this._ready = false;
    }
  }
}
