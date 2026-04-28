# RAG index refresh (AI Scholar)

The chat pipeline reads **only** embedded chunks in the vector store (`data/processed/vector-index.json` locally, or `public.rag_chunks` in Postgres when `DATABASE_URL` is set). Nothing is “trained” at request time: you must **preprocess** source data into `chunks.json`, then **rebuild the index**.

## One-time / after data changes

1. **Preprocess** (builds `data/processed/chunks.json` from Quran, Hadith, Ibadat, and site **knowledge** JSON):

   ```bash
   npx tsx scripts/preprocess/run.ts
   ```

2. **Embed & upload** (same chunks → vectors):

   ```bash
   npm run rebuild-index
   ```

3. **Environment**
   - `VECTOR_STORE=local` → local JSON index only; `DATABASE_URL` ignored.
   - `DATABASE_URL` set (no `VECTOR_STORE=local`) → Supabase pgvector; run `supabase/migrations/*_rag_chunks_pgvector.sql` on that DB first.
   - `LOG_RAG=1` → structured logs from retrieval (`lib/rag/rag-log.ts`) for debugging.

4. **Production** — re-run both steps in CI or your deploy after changing `data/raw`, `data/ibadat`, `data/sahaba`, `data/ahl-al-bayt`, `data/manual/prophets`, or knowledge graph JSON, then deploy so the new index is used.

## Verify counts

After preprocess, `chunks.json` includes `meta` with per-type chunk counts. After rebuild, the script prints how many rows were indexed.

## Golden checks

See [`data/rag-golden-questions.json`](D:\Projects\PP\Qur'an+Hadees_Platform_+_AI-Bot\data\rag-golden-questions.json) for sample queries to run manually against `/api/chat` after an index refresh.
