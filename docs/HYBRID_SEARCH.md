# Hybrid Search System

The Explore search uses a **hybrid semantic search** that combines vector embeddings with keyword scoring for better relevance and multilingual support.

## Architecture

```
UI (Explore) → /api/search → hybridSearch() → VectorStore + Keyword Scoring → Ranked Results
```

## Components

### 1. Vector Search

- **EmbeddingService**: Converts query text into a 384-dimensional vector (currently `MockEmbeddingService` using deterministic hashing).
- **LocalJsonVectorStore**: Loads `data/processed/vector-index.json` and performs cosine similarity search.
- **Flow**: `embed(query)` → `vectorStore.search(queryVector, { topK: 50, threshold: 0.55 })`
- Vector search retrieves a wide pool of candidates (50) above the similarity threshold.

### 2. Keyword Scoring

- **Query Normalizer** (`lib/search/query-normalizer.ts`): Expands the query into tokens:
  - Lowercase, remove punctuation
  - Expand Islamic terms via dictionary (e.g. `charity` → `[charity, sadaqah, صدقہ, زکوٰۃ, zakat]`)
- **Keyword Score**: For each candidate chunk, count how many query tokens appear in the chunk text.
- Longer token matches get a small bonus.
- **Normalization**: Keyword score is normalized to [0, 1] by dividing by the max score among candidates.

### 3. Hybrid Ranking

- **Formula**: `final_score = 0.7 * vector_score + 0.3 * keyword_score`
- Vector search captures semantic similarity; keyword scoring boosts exact matches.
- Results are sorted by `final_score` descending and limited to top 10 (or 30 for Explore).

### 4. Query Normalization

- **Input**: Raw user query (e.g. `"namaz"`, `"charity"`, `"صبر"`).
- **Output**: Expanded tokens for keyword matching.
- **Dictionary** (`ISLAMIC_TERM_DICT`): Maps common terms to multilingual equivalents:
  - `charity` → `[charity, sadaqah, صدقہ, زکوٰۃ, zakat, ...]`
  - `patience` → `[patience, sabr, صبر]`
  - `prayer` → `[prayer, salah, نماز, صلاة, namaz, salat]`
  - etc.

## Result Structure

Each result includes:

- `id`: Chunk ID
- `type`: `"quran"` or `"hadith"`
- `arabic`: Arabic text
- `urdu_translation`: Urdu translation
- `reference`: Reference string
- `score`: Final hybrid score

**Quran metadata**: `surah`, `ayah_numbers`  
**Hadith metadata**: `collection`, `book`, `hadith_number`

## Performance

- **Vector index**: Loaded once at server start and reused across requests (singleton).
- **Embedding service**: Singleton instance.
- **Filters**: Surah, collection, and type filters are applied after vector retrieval.

## File Locations

| File | Purpose |
|------|---------|
| `lib/search/hybrid-search.ts` | Main hybrid search logic |
| `lib/search/query-normalizer.ts` | Query normalization and Islamic term expansion |
| `lib/vector-store/local-json-store.ts` | Vector store implementation |
| `lib/embeddings/mock-embedding-service.ts` | Hash-based embeddings (replace with real model for production) |
| `app/api/search/route.ts` | Explore search API |

## Future Improvements

- Replace `MockEmbeddingService` with a real embedding model (e.g. @xenova/transformers) for true semantic similarity.
- Add more Islamic terms to the query normalizer dictionary.
- Tune `VECTOR_WEIGHT` / `KEYWORD_WEIGHT` based on user feedback.
