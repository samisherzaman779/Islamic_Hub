# Pinecone Vector Store Setup

Production vector search uses Pinecone when `PINECONE_API_KEY` and `PINECONE_INDEX` are set. Otherwise, the app falls back to local JSON (`vector-index.json`).

## 1. Create Pinecone Account

1. Sign up at [pinecone.io](https://www.pinecone.io/)
2. Create an API key from the Pinecone console

## 2. Create Index

1. In the Pinecone console, create a new index
2. Use these settings:
   - **Name**: `quran-hadith-index` (or match `PINECONE_INDEX` in `.env`)
   - **Dimensions**: `384` (BGE embedding model)
   - **Metric**: `cosine`
   - **Cloud/Region**: Choose nearest to your deployment

## 3. Configure Environment

Add to `.env`:

```
PINECONE_API_KEY=your-api-key
PINECONE_INDEX=quran-hadith-index
PINECONE_NAMESPACE=v2
```

- `PINECONE_NAMESPACE` is optional; defaults to `v2` (embedding version). Use different namespaces for different embedding versions.

## 4. Rebuild Index

With env vars set:

```bash
npm run rebuild-index
```

This upserts all chunks from `chunks.json` to Pinecone. For local fallback (no Pinecone env), it writes `vector-index.json` instead.

## Fallback Behavior

| Env              | Store Used           | rebuild-index            | Search               |
|------------------|----------------------|--------------------------|----------------------|
| No PINECONE_*    | LocalJsonVectorStore | Writes vector-index.json | Loads from disk      |
| PINECONE_* set   | PineconeVectorStore  | Upserts to Pinecone      | Queries Pinecone API |
