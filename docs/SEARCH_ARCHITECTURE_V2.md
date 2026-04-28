# Search Architecture V2

Production-level semantic search for the Quran & Hadith platform.

## Overview

```
Query → BGE Embed → Vector Search (top 100) → Cross-Encoder Rerank (top 50) → Hybrid Scoring → Top 10
```

## Embedding Model

- **Model**: `Xenova/bge-small-en-v1.5` (BAAI/bge-small-en-v1.5 ONNX)
- **Dimension**: 384
- **Query prefix**: `Represent this sentence for searching relevant passages: ` (for queries only; documents use no prefix)
- **Library**: `@huggingface/transformers`

Documents are embedded without the prefix during indexing. Queries use the prefix for optimal retrieval.

## Ayah-Level Vectors

- **Quran**: 1 ayah = 1 chunk
- **Chunk ID**: `quran:{surah}:{ayah}` (e.g. `quran:2:261`)
- **Metadata**: `{ surah, ayah, arabic, urdu_translation, tafseer?, topics? }`

Each ayah is a separate vector, improving precision for verse-level search.

## Embedding Text Format

Embedding text includes structured context for better semantic matching:

```
Surah Al-Baqarah Ayah 261

Arabic:
...

Urdu Translation:
...

Topics:
charity sadaqah zakat spending wealth
```

- Surah name (transliteration)
- Ayah number
- Arabic text
- Urdu translation
- Optional tafseer
- Topic hints (extracted from content)

## Topic Metadata

- **Schema**: `metadata.topics?: string[]`
- **Extraction**: Keyword matching against Islamic term dictionary (charity, patience, prayer, fasting, etc.)
- **Use**: Topic match score in hybrid ranking

## Hybrid Ranking

**Formula**:
```
final_score = 0.6 * vector_score + 0.2 * keyword_score + 0.2 * topic_match_score
```

- **Vector score**: Cosine similarity (BGE) or normalized reranker score
- **Keyword score**: Token matches from query normalization (Islamic term expansion)
- **Topic score**: Overlap between query tokens and chunk topics

## Reranking

- **Model**: `Xenova/ms-marco-MiniLM-L-6-v2` (cross-encoder/ms-marco-MiniLM-L-6-v2 ONNX)
- **Flow**: Vector search returns top 100 → rerank to top 50 → hybrid scoring → top 10
- **Purpose**: Cross-encoder scores query–passage pairs for higher relevance

## Vector Store

- **Production**: Pinecone (when `PINECONE_API_KEY` and `PINECONE_INDEX` are set). See [PINECONE_SETUP.md](./PINECONE_SETUP.md).
- **Development**: Local JSON (`vector-index.json`) when Pinecone env vars are not set.

## File Locations

| File | Purpose |
|------|---------|
| `lib/embeddings/bge-embedding-service.ts` | BGE embeddings |
| `lib/search/hybrid-search.ts` | Hybrid search orchestration |
| `lib/search/reranker.ts` | Cross-encoder reranking |
| `lib/search/query-normalizer.ts` | Query normalization + Islamic term expansion |
| `scripts/preprocess/chunking.ts` | 1 ayah = 1 chunk |
| `scripts/preprocess/embedding-text.ts` | Embedding text builder |
| `scripts/preprocess/topic-extractor.ts` | Topic extraction |
| `scripts/rebuild-index.ts` | Vector index rebuild |

## Rebuild Data

After schema or embedding changes:

```bash
npm run preprocess
npm run rebuild-index
```

## Embedding Version

- **v2**: BGE + ayah-level chunks + topics
- Stored in `EmbeddingPayload.embedding_version`
- Vector store filters by version
