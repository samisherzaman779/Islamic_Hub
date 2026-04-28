# Quran & Hadith — Data Flow Guide (Concise)

## Overview

```
Raw Data → Ingestion → Preprocess (Chunking) → chunks.json → Vectorization → vector-index.json
                                                      ↓
                                              Runtime: Keyword Search / Vector Search
```

---

## 1. Data Ingestion (Input)

**Source:** `data/raw/quran.json`, `data/raw/hadith.json`

**How to add data:**
```bash
npm run ingest -- --format=url --source=https://...
npm run ingest -- --format=pdf --source=./quran.pdf
npm run ingest -- --format=csv --source=./quran.csv
npm run ingest -- --format=docx --source=./quran.docx
```

**Output:** Raw JSON with structure:
- **Quran:** `{ surah, ayah, arabic, urdu_translation, tafseer? }`
- **Hadith:** `{ collection, book, hadith_number, arabic, urdu_translation, reference }`

---

## 2. Preprocessing (Chunking)

**Script:** `scripts/preprocess/run.ts`  
**Command:** `npm run preprocess`

**Flow:**
1. Load raw from `data/raw/quran.json`, `data/raw/hadith.json`
2. Validate (surah/ayah bounds, hadith structure)
3. **Chunk:**
   - **Quran:** Ayah-safe, 300–800 tokens, never split ayah, never cross surah
   - **Hadith:** 1 hadith = 1 chunk
4. **Urdu normalize:** Zero-width chars removed, Unicode NFC
5. **Chunk ID:** `quran:1:1-7:78c7ffda` or `hadith:Sahih Bukhari:76:5733:abc123`

**Output:** `data/processed/chunks.json`

**Chunk structure (EmbeddingPayload):**
```ts
{
  id: "quran:2:1-7:bb81a5f1",
  text: "arabic + urdu concatenated",  // for embedding/search
  metadata: { type, surah, ayahStart, ayahEnd, arabic, urdu_translation },
  type: "quran" | "hadith",
  embedding_version: "v1"
}
```

---

## 3. Vectorization (Optional — for RAG/Chat)

**Script:** `scripts/rebuild-index.ts`  
**Command:** `npm run rebuild-index`

**Flow:**
1. Load chunks from `data/processed/chunks.json` (ProcessedChunkRepository)
2. For each chunk: `embed(chunk.text)` → 384-dim vector (MockEmbeddingService uses SHA256 hash)
3. Store `{ payload, vector }` in LocalJsonVectorStore
4. Save to `data/processed/vector-index.json`

**Note:** MockEmbeddingService = hash-based, not semantic. Real embeddings (e.g. sentence-transformers) would improve RAG.

---

## 4. Runtime Data Loading

| Component | Reads From | When |
|-----------|------------|------|
| **ProcessedChunkRepository** | `data/processed/chunks.json` | Keyword search, rebuild-index |
| **LocalJsonVectorStore** | `data/processed/vector-index.json` | Vector search (Chat/RAG) |

**Explore search (current):** Uses **keyword search only** → reads `chunks.json` via ProcessedChunkRepository. No vector index used.

**Chat / AI Scholar:** Uses RAG → `retrieveRelevantContext` → vector store + embeddings.

---

## 5. Search Flow (Explore)

```
User query "charity"
    → expandQueryForSearch() → ["charity", "صدقہ", "sadaqah", ...]
    → keywordSearchChunks(keywords)
    → ProcessedChunkRepository.load() → getAllChunks()
    → For each chunk: if chunk.text includes any keyword → score++
    → Sort by score, apply filters (surah/collection)
    → Return top 30
```

---

## 6. File Summary

| File | Purpose |
|------|---------|
| `data/raw/quran.json` | Raw Quran (ingestion output) |
| `data/raw/hadith.json` | Raw Hadith (ingestion output) |
| `data/processed/chunks.json` | Chunked, embedding-ready (preprocess output) |
| `data/processed/vector-index.json` | Vectors for RAG (rebuild-index output) |

---

## 7. Commands Cheat Sheet

```bash
npm run ingest -- --format=url --source=<url>   # Add data
npm run preprocess                              # Chunk → chunks.json
npm run rebuild-index                           # Vectorize → vector-index.json
```
