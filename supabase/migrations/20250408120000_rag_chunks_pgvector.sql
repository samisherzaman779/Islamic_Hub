-- RAG vector store: pgvector + JSON payload (replaces local vector-index.json / Pinecone)
-- BGE small: 384 dimensions (see lib/embeddings/bge-embedding-service.ts)
--
-- Apply:
--   Supabase Dashboard → SQL Editor → New query → paste → Run
--   or: npx supabase db push (if Supabase CLI linked to this project)

CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS public.rag_chunks (
  id TEXT PRIMARY KEY,
  embedding vector(384) NOT NULL,
  embedding_version TEXT NOT NULL,
  payload JSONB NOT NULL
);

COMMENT ON TABLE public.rag_chunks IS 'RAG chunks: embeddings + full EmbeddingPayload for retrieval';

CREATE INDEX IF NOT EXISTS rag_chunks_embedding_hnsw
  ON public.rag_chunks
  USING hnsw (embedding vector_cosine_ops);

CREATE INDEX IF NOT EXISTS rag_chunks_embedding_version_idx
  ON public.rag_chunks (embedding_version);

ALTER TABLE public.rag_chunks ENABLE ROW LEVEL SECURITY;

-- Cosine distance (<=>): lower = more similar. Score matches LocalJsonVectorStore-style [0,1] similarity.
CREATE OR REPLACE FUNCTION public.match_rag_chunks(
  query_embedding vector(384),
  match_count integer DEFAULT 80,
  filter_embedding_version text DEFAULT NULL
)
RETURNS TABLE (
  id text,
  payload jsonb,
  similarity double precision
)
LANGUAGE sql
STABLE
PARALLEL SAFE
SET search_path = public
AS $$
  SELECT
    c.id,
    c.payload,
    LEAST(
      1.0::double precision,
      GREATEST(
        0.0::double precision,
        (1.0::double precision - (c.embedding <=> query_embedding))::double precision
      )
    ) AS similarity
  FROM public.rag_chunks AS c
  WHERE filter_embedding_version IS NULL
     OR c.embedding_version = filter_embedding_version
  ORDER BY c.embedding <=> query_embedding
  LIMIT LEAST(match_count, 500);
$$;

COMMENT ON FUNCTION public.match_rag_chunks IS 'ANN search: payload + cosine similarity; call from server with pooled connection';

CREATE OR REPLACE FUNCTION public.truncate_rag_chunks()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  TRUNCATE TABLE public.rag_chunks;
$$;

COMMENT ON FUNCTION public.truncate_rag_chunks IS 'Full reindex: empty rag_chunks (server / service role only)';

-- Lock down RPC access in Dashboard: disable PostgREST exposure or add policies in a follow-up migration.
